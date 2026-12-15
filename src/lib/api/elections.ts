import type { Election, ElectionCode } from "@/lib/elections";
import { termRange, TERM_LENGTH_YEARS } from "@/lib/format/term";
import type { ElectionView, PastElectionKind, PeopleQuery } from "./types";

/**
 * Elections → the API's people filters (docs "People filters"), next to the services that take them
 * (listPeople, getRepresentatives).
 */

/** The people filter (`election_type`) of each election code. */
const peopleFilterOf: Record<ElectionCode, PastElectionKind> = {
  ac_general: "assembly",
  pc_general: "lok_sabha",
};

/** The kind of an election ("assembly" | "lok_sabha"): its code as the API people filter. */
export function electionKind(election: Election): PastElectionKind {
  return peopleFilterOf[election.type];
}

/**
 * People filters for an election's term: `tenure` "2019-2024" and `term` "2019". Tenure also matches terms that only
 * overlap by a year, so callers keep only rows whose `term` equals `term` (see ofTerm).
 */
export function peopleQuery(election: Election): PeopleQuery {
  return {
    electionType: electionKind(election),
    tenure: `${election.year}-${election.year + TERM_LENGTH_YEARS}`,
    term: String(election.year),
  };
}

/** The election chosen in the filter, as the API adapters take it ("now" = people in office today). */
export function electionView(election: Election | null): ElectionView {
  if (!election) return { kind: "now" };
  const past = { key: election.key, year: election.year, range: termRange(election.year), query: peopleQuery(election) };
  return past.query.electionType === "assembly" ? { kind: "assembly", ...past } : { kind: "lok_sabha", ...past };
}
