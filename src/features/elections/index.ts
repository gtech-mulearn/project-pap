/**
 * 03 election filter, UI side (import from "@/features/elections"): the ElectionFilter component, its options and
 * types. Re-exported for pages: the election domain (lib/elections.ts), its API view (lib/api/elections.ts) and the
 * term format (lib/format/term.ts).
 */
export { ElectionFilter } from "./components/ElectionFilter";
export { electionFilterOptions } from "./options";
export type * from "./types";
export {
  ELECTIONS,
  ELECTION_NOW,
  findElection,
  type Election,
  type ElectionCode,
  type ElectionFilterKey,
  type ElectionKey,
} from "@/lib/elections";
export { electionView } from "@/lib/api/elections";
export type { ElectionView } from "@/lib/api/types";
export { termRange, TERM_LENGTH_YEARS } from "@/lib/format/term";
