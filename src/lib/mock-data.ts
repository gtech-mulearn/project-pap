import type { ElectionKey } from "@/lib/elections";
import type { SelectedTerms, Term, TermId } from "./mock-data.types";

/** Figma 04a: the terms on offer, newest first in each group. */
export const TERMS: readonly Term[] = [
  { id: "a16", group: "assembly", current: true },
  { id: "a15", group: "assembly", current: false },
  { id: "ls18", group: "lokSabha", current: true },
  { id: "ls17", group: "lokSabha", current: false },
  { id: "c2025", group: "council", current: true },
  { id: "c2020", group: "council", current: false },
];

export const CURRENT_TERMS: SelectedTerms = { assembly: "a16", lokSabha: "ls18", council: "c2025" };

/**
 * The earlier terms the API can show, as the `?election=` they open (05p). Council terms are not on the API, so the
 * 2020 council is listed but cannot be opened.
 */
export const TERM_ELECTION: Partial<Record<TermId, ElectionKey>> = { a15: "assembly-2021", ls17: "lok-sabha-2019" };
