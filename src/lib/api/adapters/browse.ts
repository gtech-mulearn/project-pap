import type { Localized } from "@/lib/i18n";
import { findElection } from "@/lib/elections";
import { TERM_ELECTION } from "@/lib/mock-data";
import type { DistrictDetail, GlanceFigure, PlaceSummary, TermId } from "@/lib/mock-data.types";
import { electionView } from "../elections";
import { awaitsCheck, factValue, localize, localizeFact } from "../format";
import { getFunds, getOverview, getRepresentatives, listChildPlaces, listPeople, listPlaces, listPlacesWithin } from "../services";
import type { Funds, PersonListItem, PlaceListItem } from "../types";
import { ofTerm } from "./common";

/** "error" when the request failed, so a failed call is never read as "nothing" or 0. */
async function figure<T>(request: Promise<T>, read: (value: T) => GlanceFigure): Promise<GlanceFigure> {
  try {
    return read(await request);
  } catch {
    return "error";
  }
}

/**
 * The statements a seat's allocation is read from: each fund's newest statement (`is_latest`, set per fund, year and
 * place), in the latest financial year among them. Older statements stay in the API as history; counting them too,
 * or a fund's earlier years, would count the same money twice (an MP fund's figure is a running total for the term).
 */
function countedPositions(funds: Funds): Funds["positions"] {
  const latest = funds.positions.filter((p) => p.is_latest);
  if (funds.coverage.funds !== "available" || latest.length === 0) return [];
  const year = Math.max(...latest.map((p) => p.financial_year_start));
  return latest.filter((p) => p.financial_year_start === year);
}

/** The latest financial year's allocation at a seat (every fund the seat holds), or "notAdded" when none is loaded. */
export function yearAllocation(funds: Funds): GlanceFigure {
  const counted = countedPositions(funds);
  if (counted.length === 0) return "notAdded";
  const amounts = counted.map((p) => factValue(p.allocated_paise));
  return amounts.every((a): a is number => a !== null) ? amounts.reduce((sum, a) => sum + a, 0) : "notAdded";
}

/**
 * The statement date of the figure yearAllocation counted, only when every counted row is an MP fund
 * (`fund.group` "mp_fund": allocated so far this term, filed under the year of its `as_of`). Other funds' figures may
 * mean something else, so they get no date and no "so far this term" label.
 */
export function mpFundAsOf(funds: Funds): string | undefined {
  const counted = countedPositions(funds);
  if (counted.length === 0 || !counted.every((p) => p.fund.group === "mp_fund" && p.as_of)) return undefined;
  return counted.map((p) => p.as_of as string).sort().at(-1);
}

/** A total of several figures: an error anywhere is an error, a missing part leaves the total "notAdded". */
function sumFigures(parts: GlanceFigure[]): GlanceFigure {
  if (parts.includes("error")) return "error";
  return parts.every((p): p is number => typeof p === "number") ? parts.reduce((sum, p) => sum + p, 0) : "notAdded";
}

/** The name of the one person of `level` in an earlier term (`TERM_ELECTION`), from the people filters. */
async function earlierHolder(placeId: string, level: "mla" | "mp", termId: TermId): Promise<Localized | undefined> {
  const key = TERM_ELECTION[termId];
  const view = electionView(key ? findElection(key) : null);
  if (view.kind === "now") return undefined;
  const reps = await getRepresentatives(placeId, level, view.query.electionType, view.query.tenure);
  const rep = ofTerm(reps, level, view.query.term)[0];
  return rep ? localize(rep.person.name) : undefined;
}

/** Everyone of `level` inside a place in an earlier term (`TERM_ELECTION`): one GET /people?place= for all its seats. */
async function earlierHoldersIn(placeId: string, level: "mla" | "mp", termId: TermId): Promise<PersonListItem[]> {
  const key = TERM_ELECTION[termId];
  const view = electionView(key ? findElection(key) : null);
  if (view.kind === "now") return [];
  return ofTerm(await listPeople(level, view.query.electionType, view.query.tenure, placeId), level, view.query.term);
}

const headName = (place: PlaceListItem) => (place.head ? localize(place.head.person.name) : undefined);

/**
 * V6 04 District (pilot), from the API: its Lok Sabha seat, the Assembly seats inside it and its corporations, each
 * with the member of every term the records hold (GET /places `head` now; the people filters for earlier terms), and
 * the four glance figures. Figures the API has not loaded are "notAdded", a failed request is "error", never 0.
 * shortcut: the API has no district rows yet (v1.2 §10.1: GET /places?type=district is empty), so the pilot district
 * is the Lok Sabha seat with the district's slug; read the district (and `within` it) once districts are loaded.
 */
export async function loadDistrict(slug: string): Promise<DistrictDetail | null> {
  const pc = (await listPlaces("lok_sabha_constituency")).find((p) => p.slug === slug);
  if (!pc) return null;

  // Everything that needs only the Lok Sabha seat at once; then the seats' funds.
  const [children, bodies, mpPast, mlaPastRows, works, mpFunds, mpFundsAsOf] = await Promise.all([
    listChildPlaces(pc.id),
    listPlacesWithin(pc.id, "local_body"),
    earlierHolder(pc.id, "mp", "ls17"),
    earlierHoldersIn(pc.id, "mla", "a15"),
    figure(getOverview(pc.id), (o) =>
      o.coverage.works === "available" ? Object.values(o.works_by_status).reduce((n: number, v) => n + (v ?? 0), 0) : "notAdded",
    ),
    figure(getFunds(pc.id), yearAllocation),
    // Same cached request as the line above; a failure leaves the figure "error" there and no date here.
    getFunds(pc.id).then(mpFundAsOf, () => undefined),
  ]);
  const seats = children.filter((p) => p.type === "assembly_constituency");
  const corporations = bodies.filter((b) => b.local_body_type === "mcorp");
  // The seat's first row of that term, in the API's order (as per-seat GET …/representatives gives it).
  const mlaPast = seats.map((s) => {
    const row = mlaPastRows.find((r) => r.place.id === s.id);
    return row ? localize(row.person.name) : undefined;
  });
  const mlaFunds = await Promise.all(seats.map((s) => figure(getFunds(s.id), yearAllocation))).then(sumFigures);

  const holders = (now: Localized | undefined, nowId: TermId, past: Localized | undefined, pastId: TermId) =>
    ({ ...(now && { [nowId]: now }), ...(past && { [pastId]: past }) }) as Partial<Record<TermId, Localized>>;
  const assembly: PlaceSummary[] = seats.map((s, i) => ({
    slug: s.slug,
    kind: "assembly",
    name: localizeFact(s.name),
    nameAwaiting: awaitsCheck(s.name),
    holders: holders(headName(s), "a16", mlaPast[i], "a15"),
    localBodyCount: s.local_body_count || undefined,
  }));
  const count = (term: TermId) => assembly.filter((s) => s.holders[term]).length;

  return {
    slug,
    lokSabha: {
      slug: pc.slug,
      kind: "lokSabha",
      name: localizeFact(pc.name),
      nameAwaiting: awaitsCheck(pc.name),
      holders: holders(headName(pc), "ls18", mpPast, "ls17"),
      assemblyCount: seats.length || undefined,
    },
    assembly,
    corporations: corporations.map((c) => ({
      slug: c.slug,
      kind: "corporation",
      name: localizeFact(c.name),
      nameAwaiting: awaitsCheck(c.name),
      holders: holders(headName(c), "c2025", undefined, "c2020"),
    })),
    glance: {
      mp: { ls18: pc.head ? 1 : 0, ls17: mpPast ? 1 : 0 },
      mla: { a16: count("a16"), a15: count("a15") },
      seats: seats.length,
      works,
      mpFundsPaise: mpFunds,
      ...(mpFundsAsOf && { mpFundsAsOf }),
      mlaFundsPaise: mlaFunds,
      // No endpoint publishes plan fund to local bodies yet.
      planFundPaise: "notAdded",
    },
  };
}
