import { factValue } from "@/lib/api/format";
import { listPromises } from "@/lib/api/services";
import type { Fact, LangMap, PromiseApi } from "@/lib/api/types";
import { findOffice } from "./person";
import type { PersonPromise } from "./person.types";

// The row format is unconfirmed (see PromiseApi), so a missing title is tolerated rather than thrown on.
const isFact = (value: Fact<LangMap> | LangMap | undefined): value is Fact<LangMap> =>
  typeof value === "object" && value !== null && "claim_id" in value;

/** An API promise row in the shape the Manifesto tab draws. */
export function toPersonPromise(row: PromiseApi): PersonPromise {
  return {
    id: row.id,
    title: (isFact(row.title) ? factValue(row.title) : row.title) ?? {},
    category: row.category ?? null,
    status: row.status,
    evidence: row.evidence?.title ?? null,
    year: row.election?.year ?? null,
  };
}

/**
 * A sitting MLA's promises: the seat's promises that are theirs.
 * The API filters promises by place only (`person` is ignored), so rows naming another person are dropped.
 */
export async function loadPersonPromises(slug: string): Promise<PersonPromise[]> {
  const office = await findOffice(slug);
  if (!office) return [];
  const rows = await listPromises(office.place.id);
  return rows.filter((row) => !row.person || row.person.id === office.person.id).map(toPersonPromise);
}
