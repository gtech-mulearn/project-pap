import { cache } from "react";
import { liveCopy } from "@/data/live-copy";
import { partyAwaitsCheck, partyFromApi, partyText } from "@/data/parties";
import { placeHref, placeName } from "@/lib/api/adapters/common";
import { awaitsCheck, formatCount, localize } from "@/lib/api/format";
import { getContest, listContests, listPlaces } from "@/lib/api/services";
import type { ContestDetail, ContestListItem, ContestTotals, Fact, PlaceRef } from "@/lib/api/types";
import { readPage, type FilterOption } from "@/lib/browse";
import { mapLocalized, t, type Localized, type MessageKey } from "@/lib/i18n";
import { routes } from "@/lib/routes";

const PAGE_SIZE = 20;

const msg = (key: MessageKey, vars?: Record<string, string | number>) => mapLocalized((lang) => t(lang, key, vars));
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const join = (parts: Localized[]) => mapLocalized((lang) => parts.map((part) => part[lang]).join(" · "));

/** An election with no name on record is called by its year. */
const electionName = ({ name, year }: ContestListItem["election"]) => localize(name, msg("results.electionYear", { year }));

const seatKind = (seat: PlaceRef): Localized | undefined =>
  seat.type === "ac" ? liveCopy.levels.mla : seat.type === "pc" ? liveCopy.levels.mp : seat.type === "ward" ? liveCopy.levels.ward_member : undefined;

/** "Paravur assembly constituency": Ernakulam is both an assembly and a Lok Sabha seat. */
function seatFullName(seat: PlaceRef): Localized {
  const name = placeName(seat, seat.type);
  return seat.type === "ac" ? liveCopy.assemblyName(name) : seat.type === "pc" ? liveCopy.lokSabhaName(name) : name;
}

const turnout = (pct: number) => msg("results.turnoutPct", { pct });
/** Only the API's margin: it is null when no winner or not every vote is recorded, and is never worked out here (#74). */
const margin = (contest: ContestListItem): Localized | null =>
  contest.margin_votes === null
    ? null
    : msg(contest.margin_pct_points === null ? "results.marginVotes" : "results.marginBoth", {
        votes: formatCount(contest.margin_votes),
        pct: contest.margin_pct_points ?? 0,
      });

// ---- The list, /results

export type ResultsQuery = Partial<Record<"election" | "place" | "page", string | string[]>>;

/** One option per value, in the order they first appear. */
const unique = (options: FilterOption[]) => [...new Map(options.map((option) => [option.value, option])).values()];

/** Every contest on record, newest election first (the API's order), narrowed to one election or seat. */
export async function loadResultsPage(query: ResultsQuery) {
  const contests = await listContests();
  const [election, place] = [first(query.election), first(query.place)];
  const found = contests.filter((c) => (!election || c.election.id === election) && (!place || c.seat.id === place));
  const page = readPage(query);
  return {
    election,
    place,
    elections: unique(contests.map((c) => ({ value: c.election.id, label: electionName(c.election), group: seatKind(c.seat) }))),
    places: unique(contests.map((c) => ({ value: c.seat.id, label: placeName(c.seat, c.seat.type), group: seatKind(c.seat) }))),
    rows: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((c) => {
      const won = margin(c);
      return {
        id: c.id,
        icon: "ballot" as const,
        title: placeName(c.seat, c.seat.type),
        caption: join([
          electionName(c.election),
          ...(c.turnout_pct === null ? [] : [turnout(c.turnout_pct)]),
          ...(won ? [mapLocalized((lang) => `${t(lang, "results.margin")}: ${won[lang]}`)] : []),
        ]),
        href: routes.result(c.id),
      };
    }),
    total: found.length,
    page,
    pages: Math.max(1, Math.ceil(found.length / PAGE_SIZE)),
  };
}
export type ResultsPage = Awaited<ReturnType<typeof loadResultsPage>>;

export const resultsHref = ({ election, place }: Pick<ResultsPage, "election" | "place">, page = 1) =>
  routes.results({ election, place, page: page > 1 ? String(page) : undefined });

// ---- One contest, /results/[contest ID]

type Figure = { label: Localized; value: Localized; awaiting?: boolean; source?: string };

const NUMBERS = [
  ["electors", "results.electors"],
  ["votes_polled", "results.polled"],
  ["valid_votes", "results.valid"],
  ["nota_votes", "results.nota"],
  ["rejected_votes", "results.rejected"],
  ["tendered_votes", "results.tendered"],
] as const satisfies readonly (readonly [keyof ContestTotals, MessageKey])[];

const count = (fact: Fact<number>) => mapLocalized(() => formatCount(fact.value));

function figures(contest: ContestDetail): Figure[] {
  const won = margin(contest);
  const numbers = NUMBERS.map(([key, label]): Figure => {
    const fact = contest[key];
    if (fact) return { label: msg(label), value: count(fact), awaiting: awaitsCheck(fact), source: fact.source };
    // No official figure: the candidates' votes added up, under a name that says so.
    if (key === "valid_votes" && contest.valid_votes_calculated !== null)
      return { label: msg("results.validAdded"), value: mapLocalized(() => formatCount(contest.valid_votes_calculated!)) };
    return { label: msg(label), value: liveCopy.notAddedYet };
  });
  if (contest.turnout_pct !== null) numbers.splice(2, 0, { label: msg("results.turnout"), value: mapLocalized(() => `${contest.turnout_pct}%`) });
  return won ? [...numbers, { label: msg("results.margin"), value: won }] : numbers;
}

/** One contest with every candidate in the API's result order; null when there is no such contest. */
export const loadContest = cache(async (id: string) => {
  const contest = await getContest(id);
  if (!contest) return null;
  const { seat, election } = contest;
  const type = seat.type === "ac" ? "assembly_constituency" : seat.type === "pc" ? "lok_sabha_constituency" : null;
  // Only the link to the seat's page needs the list: without it the results still open.
  const places = type ? await listPlaces(type).catch(() => []) : [];
  const candidates = contest.candidates.map((c) => ({
    id: c.candidacy_id,
    name: localize(c.person.name),
    href: routes.person(c.person.id),
    party: partyText(partyFromApi(c.party?.value)),
    partyAwaiting: partyAwaitsCheck(c.party),
    // The rank by votes; null when the votes are not recorded.
    position: c.position,
    votes: c.votes && { count: formatCount(c.votes.value), pct: c.vote_share_pct, awaiting: awaitsCheck(c.votes), source: c.votes.source },
    // The recorded result only: position 1 is never taken for a win.
    won: c.declared_winner?.value === true ? { awaiting: awaitsCheck(c.declared_winner), source: c.declared_winner.source } : null,
  }));
  return {
    id: contest.id,
    seat: placeName(seat, seat.type),
    seatFullName: seatFullName(seat),
    seatHref: type ? placeHref(seat.id, type, new Map(places.map((place) => [place.id, place]))) : undefined,
    election: electionName(election),
    countOn: election.count_on,
    candidates: [...candidates.filter((c) => c.position !== null), ...candidates.filter((c) => c.position === null)],
    winners: candidates.filter((c) => c.won),
    figures: figures(contest),
  };
});
export type Contest = NonNullable<Awaited<ReturnType<typeof loadContest>>>;
