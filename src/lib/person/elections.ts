import { cache } from "react";
import { partyAwaitsCheck, partyFromApi, partyText } from "@/data/parties";
import { placeName } from "@/lib/api/adapters/common";
import { awaitsCheck, localize } from "@/lib/api/format";
import { getPerson, listContests } from "@/lib/api/services";
import type { ContestListItem, PersonDetail } from "@/lib/api/types";
import { routes } from "@/lib/routes";
import type { PersonElection } from "./person.types";

/** A person's elections, newest first, each winner with the API's own margin (found by contest ID, never worked out). */
export function toPersonElections(
  elections: PersonDetail["elections"],
  contests: Pick<ContestListItem, "id" | "margin_votes">[],
): PersonElection[] {
  const margins = new Map(contests.map((contest) => [contest.id, contest.margin_votes]));
  return [...elections]
    .sort((a, b) => b.election.year - a.election.year)
    .map((e) => ({
      id: e.contest_id,
      year: e.election.year,
      name: localize(e.election.name),
      seat: placeName(e.seat, e.seat.type),
      party: e.party ? partyText(partyFromApi(e.party.value)) : null,
      partyAwaiting: partyAwaitsCheck(e.party),
      won: e.declared_winner === true,
      marginVotes: e.declared_winner === true ? (margins.get(e.contest_id) ?? null) : null,
      votes: e.votes && { count: e.votes.value, pct: e.vote_share_pct, awaiting: awaitsCheck(e.votes) },
      href: routes.result(e.contest_id),
    }));
}

/**
 * The Elections section of a person in office. The person is already read for the page (React `cache`), so this adds
 * one request, GET /contests, and only for someone who won. If it fails, the wins show without their margins.
 */
export const loadPersonElections = cache(async (personId: string): Promise<PersonElection[]> => {
  const elections = (await getPerson(personId))?.elections ?? [];
  const contests = elections.some((e) => e.declared_winner === true) ? await listContests().catch(() => []) : [];
  return toPersonElections(elections, contests);
});
