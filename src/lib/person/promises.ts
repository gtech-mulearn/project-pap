import { liveCopy } from "@/data/live-copy";
import { awaitsCheck, factValue } from "@/lib/api/format";
import { getPerson, getPromisePage, listManifestos } from "@/lib/api/services";
import type { LangMap, ManifestoApi, PersonManifestoApi, PromiseApi, PromiseStatus } from "@/lib/api/types";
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

/** Promises per page of the Manifesto tab: a front's manifesto holds 1,289, too many to send and draw at once (#46); 25 keeps the page under 150 KB (#124). */
export const PROMISE_PAGE_SIZE = 25;

/** One manifesto of the term shown, with its promises per status: enough to read any page without the person again. */
export type PromiseTermManifesto = {
  id: string;
  year: number | null;
  counts: Partial<Record<PromiseStatus, number>>;
  /** Whose manifesto it is (frontOf); null or absent for the person's own. */
  front?: LangMap | null;
};

/** One page of a person's Manifesto tab: one election term, optionally one status. */
export type PersonPromisePage = {
  /** Terms with a manifesto, newest first. */
  years: number[];
  /** The term shown; null when their manifestos name no election year. */
  year: number | null;
  /** Every status in that term, before the status filter (the status bar). */
  counts: Partial<Record<PromiseStatus, number>>;
  /** The term's manifestos, sent back with "Show more" so the next page is one API call (#46). */
  term: PromiseTermManifesto[];
  items: PersonPromise[];
  /** Offset of the next page; null on the last. */
  nextOffset: number | null;
};

const NO_PROMISES: PersonPromisePage = { years: [], year: null, counts: {}, term: [], items: [], nextOffset: null };

/**
 * One page of a term's promises from GET /promises?manifesto= (it can run across two manifestos of one term).
 * Server Actions skip Next's fetch cache, so "Show more" reads only this, not the person and their manifestos again.
 */
export async function loadPromiseSlice(
  term: PromiseTermManifesto[],
  status: PromiseStatus | null,
  offset: number,
): Promise<Pick<PersonPromisePage, "items" | "nextOffset">> {
  const sizes = term.map((m) =>
    status ? (m.counts[status] ?? 0) : Object.values(m.counts).reduce((sum, n) => sum + (n ?? 0), 0),
  );
  const items: PersonPromise[] = [];
  let skip = offset;
  for (let i = 0; i < term.length && items.length < PROMISE_PAGE_SIZE; i++) {
    if (skip >= sizes[i]) {
      skip -= sizes[i];
      continue;
    }
    const page = await getPromisePage(term[i].id, status ?? undefined, PROMISE_PAGE_SIZE - items.length, skip);
    items.push(...page.data.map((row) => toPersonPromise(row, term[i].year, term[i].front)));
    skip = 0;
  }
  const total = sizes.reduce((sum, n) => sum + n, 0);
  const next = offset + items.length;
  return { items, nextOffset: items.length > 0 && next < total ? next : null };
}

/**
 * A sitting MLA's or MP's promises in one term (`year`, default the newest): the manifestos they stood on
 * (theirManifestos), read a page at a time from GET /promises?manifesto=, with that election's year. A party
 * manifesto is state- or nation-wide, so its promises are not narrowed to the seat (few promises name a place yet).
 */
export async function loadPersonPromisePage(
  slug: string,
  year: number | null = null,
  status: PromiseStatus | null = null,
  offset = 0,
): Promise<PersonPromisePage> {
  const office = await findOffice(slug);
  if (!office) return NO_PROMISES;
  const [person, manifestos] = await Promise.all([getPerson(office.person.id), listManifestos(undefined)]);
  if (!person) return NO_PROMISES;
  const theirs = theirManifestos(person, manifestos);
  const years = [...new Set(theirs.flatMap((m) => (m.election?.year ? [m.election.year] : [])))].sort((a, b) => b - a);
  const shown = year ?? years[0] ?? null;
  const inTerm = shown === null ? theirs : theirs.filter((m) => m.election?.year === shown);

  // One row per manifesto, for its counts.
  const heads = await Promise.all(inTerm.map((m) => getPromisePage(m.id, undefined, 1, 0)));
  const term = inTerm.map((m, i) => ({
    id: m.id,
    year: m.election?.year ?? null,
    counts: (heads[i].meta.status_counts ?? {}) as Partial<Record<PromiseStatus, number>>,
    front: frontOf(m),
  }));
  const counts: Partial<Record<PromiseStatus, number>> = {};
  for (const m of term) {
    for (const [code, n] of Object.entries(m.counts)) counts[code as PromiseStatus] = (counts[code as PromiseStatus] ?? 0) + (n ?? 0);
  }
  return { years, year: shown, counts, term, ...(await loadPromiseSlice(term, status, offset)) };
}
