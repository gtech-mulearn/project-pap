import { liveCopy } from "@/data/live-copy";
import { awaitsCheck, factValue } from "@/lib/api/format";
import { getPerson, listManifestos, listPromises } from "@/lib/api/services";
import type { ManifestoApi, PersonManifestoApi, PromiseApi, PromiseStatus } from "@/lib/api/types";
import { theirManifestos } from "@/lib/api/adapters/common";
import { findOffice } from "./person";
import type { PersonPromise } from "./person.types";

/**
 * An API promise row (v1.2 §8.2) in the shape the Manifesto tab draws. The row names no document, only how many
 * back it (`evidence_count`), so the count is the evidence line; with none, the tab says "No official record yet".
 */
export function toPersonPromise(row: PromiseApi, year: number | null, front: PersonPromise["front"] = null): PersonPromise {
  const count = row.evidence_count;
  return {
    id: row.id,
    title: factValue(row.text) ?? {},
    category: row.topic?.label ?? (row.topic?.code ? { en: row.topic.code.replace(/_/g, " ") } : null),
    status: row.status as PromiseStatus,
    evidence: count > 0 ? { en: liveCopy.source.records(count, "en"), ml: liveCopy.source.records(count, "ml") } : null,
    year,
    ...(front && { front }),
    titleAwaiting: awaitsCheck(row.text),
  };
}

/** Whose manifesto it is ("UDF", "INC"), when the person stood on their front's or party's; null for their own. */
export function frontOf(manifesto: ManifestoApi): PersonPromise["front"] {
  const m = manifesto as Partial<PersonManifestoApi>;
  if (m.via !== "front" && m.via !== "party") return null;
  const through = m.via === "front" ? m.through_front : m.through_party;
  return through?.short_name ?? through?.name ?? manifesto.issuer.name ?? null;
}

/**
 * A sitting MLA's or MP's promises: every promise of the manifestos they stood on (theirManifestos), with the year of
 * that election. A party manifesto is state- or nation-wide, so its promises are not narrowed to the seat (few promises
 * name a place yet).
 */
export async function loadPersonPromises(slug: string): Promise<PersonPromise[]> {
  const office = await findOffice(slug);
  if (!office) return [];
  const [person, manifestos] = await Promise.all([getPerson(office.person.id), listManifestos(undefined)]);
  if (!person) return [];
  const theirs = theirManifestos(person, manifestos);
  const rows = await Promise.all(theirs.map((m) => listPromises(undefined, m.id)));
  return theirs.flatMap((m, i) => rows[i].map((row) => toPersonPromise(row, m.election?.year ?? null, frontOf(m))));
}
