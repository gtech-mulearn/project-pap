// domain logic for elections (review #13: lib/elections.ts for now)

/**
 * The elections of the 03 election filter, as pure data (no copy text, no URLs, no API): the election list, its
 * keys and `?election=` parsing. The mapping to the API's people filters is lib/api/elections.ts; the term format is
 * lib/format/term.ts. Pages and features take these through "@/features/elections".
 */

/** Election code of GET /elections (`type`): Assembly or Lok Sabha general election. */
export type ElectionCode = "ac_general" | "pc_general";

/** One election: its `?election=` key, code and year. */
type ElectionOption = { key: string; type: ElectionCode; year: number };

/** The elections in the filter, newest kind first. Replace with GET /elections when integrated. */
export const ELECTIONS = [
  { key: "assembly-2026", type: "ac_general", year: 2026 },
  { key: "assembly-2021", type: "ac_general", year: 2021 },
  { key: "lok-sabha-2024", type: "pc_general", year: 2024 },
  { key: "lok-sabha-2019", type: "pc_general", year: 2019 },
] as const satisfies readonly ElectionOption[];

/** One of ELECTIONS. */
export type Election = (typeof ELECTIONS)[number];

/** `?election=` value of an election ("assembly-2021", …), derived from ELECTIONS. */
export type ElectionKey = Election["key"];

/** Filter key of "Now": no `?election=` (also what "none" or an unknown value means). */
export const ELECTION_NOW = "none" as const;

/** A key of the filter: an election or "Now". */
export type ElectionFilterKey = ElectionKey | typeof ELECTION_NOW;

/** The election of a `?election=` value, or null for "Now" (no param, "none" or an unknown value). */
export function findElection(value: string | string[] | undefined): Election | null {
  const key = Array.isArray(value) ? value[0] : value;
  return ELECTIONS.find((e) => e.key === key) ?? null;
}
