import { liveCopy } from "@/data/live-copy";
import { factValue } from "@/lib/api/format";
import { listManifestos, listPromises } from "@/lib/api/services";
import type { PromiseApi, PromiseStatus } from "@/lib/api/types";
import { findOffice } from "./person";
import type { PersonPromise } from "./person.types";

/**
 * An API promise row (v1.2 §8.2) in the shape the Manifesto tab draws. The row names no document, only how many
 * back it (`evidence_count`), so the count is the evidence line; with none, the tab says "No official record yet".
 */
export function toPersonPromise(row: PromiseApi, year: number | null): PersonPromise {
  const count = row.evidence_count;
  return {
    id: row.id,
    title: factValue(row.text) ?? {},
    category: row.topic?.label ?? (row.topic?.code ? { en: row.topic.code.replace(/_/g, " ") } : null),
    status: row.status as PromiseStatus,
    evidence: count > 0 ? { en: liveCopy.source.records(count, "en"), ml: liveCopy.source.records(count, "ml") } : null,
    year,
  };
}

/**
 * A sitting MLA's or MP's promises: the seat's promises from manifestos they or their party issued (GET /manifestos
 * ?place= names each manifesto's issuer and election; v1.2 promise rows name their manifesto, not a person).
 */
export async function loadPersonPromises(slug: string): Promise<PersonPromise[]> {
  const office = await findOffice(slug);
  if (!office) return [];
  const seat = office.place.id;
  const party = factValue(office.party)?.id ?? null;
  const [manifestos, rows] = await Promise.all([listManifestos(undefined, seat), listPromises(seat)]);
  const theirs = new Map(
    manifestos
      .filter((m) => m.issuer.id && (m.issuer.id === office.person.id || m.issuer.id === party))
      .map((m) => [m.id, m.election?.year ?? null]),
  );
  return rows.filter((row) => row.manifesto_id && theirs.has(row.manifesto_id)).map((row) => toPersonPromise(row, theirs.get(row.manifesto_id!)!));
}
