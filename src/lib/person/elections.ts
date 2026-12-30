import { cache } from "react";
import { partyAwaitsCheck, partyFromApi, partyText } from "@/data/parties";
import { placeName } from "@/lib/api/adapters/common";
import { awaitsCheck, localize } from "@/lib/api/format";
import { getPerson, listContests } from "@/lib/api/services";
import type { ContestListItem, Fact, PersonDetail } from "@/lib/api/types";
import { mapLocalized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import type { ElectionCount, PersonElection } from "./person.types";

/** A number of votes to show; null for a missing or impossible one, as the section never shows a zero. */
const votesOnRecord = (count: number | null | undefined) => (count && count > 0 ? count : null);

function electionCount(fact: Fact<number> | null | undefined): ElectionCount | null {
  const count = votesOnRecord(fact?.value);
  return count === null ? null : { count, awaiting: awaitsCheck(fact) };
}

/** "Kerala Assembly 2026" → "Kerala Assembly", as the card shows the year itself; any other name stays as it is. */
const withoutYear = (name: string, year: number) => name.replace(new RegExp(`(^|\\s+)${year}$`), "");

/**
 * A person's elections, newest first (two in one year by the day of the count). The votes polled and the winner's
 * margin are the API's own, found by contest ID and never worked out.
 */
export function toPersonElections(
  elections: PersonDetail["elections"],
  contests: Pick<ContestListItem, "id" | "election" | "votes_polled" | "margin_votes">[],
): PersonElection[] {
  const byId = new Map(contests.map((contest) => [contest.id, contest]));
  const countOn = (id: string) => byId.get(id)?.election.count_on ?? "";
  return [...elections]
    .sort((a, b) => b.election.year - a.election.year || countOn(b.contest_id).localeCompare(countOn(a.contest_id)))
    .map((e) => {
      const contest = byId.get(e.contest_id);
      const name = localize(e.election.name);
      const won = e.declared_winner === true;
      return {
        id: e.contest_id,
        year: e.election.year,
        name: mapLocalized((lang) => withoutYear(name[lang], e.election.year)),
        seat: placeName(e.seat, e.seat.type),
        party: e.party ? partyText(partyFromApi(e.party.value)) : null,
        partyAwaiting: partyAwaitsCheck(e.party),
        won,
        marginVotes: won ? votesOnRecord(contest?.margin_votes) : null,
        polled: electionCount(contest?.votes_polled),
        votes: electionCount(e.votes),
        href: routes.result(e.contest_id),
      };
    });
}

/**
 * The Elections section of a person in office. The person is already read for the page (React `cache`), so this adds
 * one request, GET /contests, and only for someone with elections. If it fails, the cards show without its numbers.
 */
export const loadPersonElections = cache(async (personId: string): Promise<PersonElection[]> => {
  const elections = (await getPerson(personId))?.elections ?? [];
  return toPersonElections(elections, elections.length > 0 ? await listContests().catch(() => []) : []);
});
