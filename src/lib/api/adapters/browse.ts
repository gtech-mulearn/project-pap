import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import type { GlanceStat, PlaceLink } from "@/data/browse";
import { liveCopy } from "@/data/live-copy";
import { findElection } from "@/lib/elections";
import { TERM_ELECTION } from "@/lib/mock-data";
import type { DistrictDetail, GlanceFigure, PlaceSummary, TermId } from "@/lib/mock-data.types";
import { electionView } from "../elections";
import { awaitsCheck, factValue, localize, localizeFact } from "../format";
import { placeSlug } from "../slugs";
import { getFunds, getOverview, getRepresentatives, listChildPlaces, listPeople, listPlaces, listPlacesWithin, placeIndex } from "../services";
import type { ElectionView, Funds, PersonListItem, PlaceListItem, Representative } from "../types";
import { assemblyRow, byLevel, countText, electionParam, joinParts, mlaNamesBySeat, mlaPart, ofTerm } from "./common";

/**
 * 03 Browse by place from the API: the same four glance tiles and three row blocks as the Figma frame.
 * Tiles the API has no data for yet (works, funds) show "—" / "Not added yet", never a sample figure.
 * Election filter: a Lok Sabha election reads each seat's MPs of that term (same number of requests) and returns the
 * notice for those rows; an Assembly election leaves the MPs as now (no notice). Either way the seat links pass the
 * choice on to the Lok Sabha page.
 */
export type BrowseData = {
  glance: GlanceStat[];
  lokSabha: PlaceLink[];
  /** "Showing Lok Sabha election 2019 (2019–2024). Not the current representatives." — only when the rows are from it. */
  lokSabhaNotice?: Localized;
  assembly: PlaceLink[];
  corporations: PlaceLink[];
};

const dash: Localized = { en: "—", ml: "—" };

/** The MP part of a Lok Sabha row: "MP: Hibi Eden" now, "MP 2019–2024: Thomas Chazhikadan" for a Lok Sabha term. */
function mpPart(reps: Representative[], view: ElectionView): Localized {
  switch (view.kind) {
    case "lok_sabha": {
      const names = ofTerm(reps, "mp", view.query.term).map((r) => localize(r.person.name));
      return liveCopy.memberOf(
        liveCopy.election.roleInTerm(liveCopy.roles.mp, view.range),
        names.length > 0 ? joinParts(names, ", ") : liveCopy.election.noOfficialRecord,
      );
    }
    default: {
      const mp = byLevel(reps, "mp")[0];
      return liveCopy.memberOf(liveCopy.roles.mp, mp ? localize(mp.person.name) : liveCopy.notAddedYet);
    }
  }
}

export async function loadBrowse(view: ElectionView = { kind: "now" }): Promise<BrowseData> {
  const [index, mlaNames] = await Promise.all([placeIndex(), mlaNamesBySeat({ kind: "now" })]);
  const corporations = index.localBodies.filter((lb) => lb.local_body_type === "mcorp");

  const [mps, mlas, overviews, pcReps, pcSeats, corpReps] = await Promise.all([
    listPeople("mp"),
    listPeople("mla"),
    Promise.all(index.lokSabha.map((p) => getOverview(p.id))),
    // Only a Lok Sabha election changes the MPs; an Assembly one keeps today's.
    Promise.all(
      index.lokSabha.map((p) =>
        view.kind === "lok_sabha"
          ? getRepresentatives(p.id, "mp", view.query.electionType, view.query.tenure)
          : getRepresentatives(p.id),
      ),
    ),
    Promise.all(index.lokSabha.map((p) => listChildPlaces(p.id))),
    Promise.all(corporations.map((c) => getRepresentatives(c.id))),
  ]);

  // Everyone currently in office as MP or MLA, across every seat the API holds (not one Lok Sabha seat).
  const mpCount = mps.filter((p) => p.is_current).length;
  const mlaCount = mlas.filter((p) => p.is_current).length;
  // Works: summed over the Lok Sabha seats (their assembly seats do not overlap); "added" if any seat has them.
  const worksTotal = overviews.reduce(
    (sum, o) => sum + Object.values(o.works_by_status).reduce((n, v) => n + (v ?? 0), 0),
    0,
  );
  const worksAdded = overviews.some((o) => o.coverage.works === "available");
  const fundsAdded = overviews.some((o) => o.coverage.funds === "available");

  const glance: GlanceStat[] = [
    {
      id: "representatives",
      icon: "user",
      // Soft hyphen: at phone widths (116 px label) "REPRESENTATIVES" does not fit and would break as "…TIVE / S"
      label: { en: "Represen\u00ADtatives", ml: "പ്രതിനിധികൾ" },
      value: { en: String(mpCount + mlaCount), ml: String(mpCount + mlaCount) },
      caption: liveCopy.glance.representativesCaption(mpCount, mlaCount),
    },
    {
      id: "projects",
      icon: "works",
      label: { en: "Projects", ml: "പദ്ധതികൾ" },
      value: worksAdded ? { en: String(worksTotal), ml: String(worksTotal) } : dash,
      caption: worksAdded ? { en: "MLA and MP works", ml: "എം.എൽ.എ, എം.പി പ്രവൃത്തികൾ" } : liveCopy.notAddedYet,
    },
    {
      id: "mla-mp-funds",
      icon: "rupee",
      label: { en: "MLA and MP funds", ml: "എം.എൽ.എ, എം.പി ഫണ്ട്" },
      // The overview reports only whether funds are loaded; totals are read on each seat's page.
      value: dash,
      caption: fundsAdded ? { en: "See each seat", ml: "ഓരോ മണ്ഡലത്തിലും കാണുക" } : liveCopy.notAddedYet,
    },
    {
      id: "plan-fund",
      icon: "rupee",
      label: { en: "Plan fund", ml: "പദ്ധതി ഫണ്ട്" },
      value: dash,
      caption: liveCopy.notAddedYet,
    },
  ];

  const lokSabha = index.lokSabha.map((p, i) => {
    const assemblyCount = pcSeats[i].filter((s) => s.type === "assembly_constituency").length;
    return {
      id: p.id,
      icon: "landmark" as const,
      title: localizeFact(p.name),
      caption: joinParts([mpPart(pcReps[i], view), countText(liveCopy.counts.assembly, assemblyCount)]),
      href: routes.place(placeSlug(p), electionParam(view)),
    };
  });

  return {
    glance,
    lokSabha,
    lokSabhaNotice:
      view.kind === "lok_sabha" ? liveCopy.election.showing(liveCopy.election.name(view.kind, view.year), view.range) : undefined,
    assembly: index.assembly.map((ac) => assemblyRow(ac, mlaPart(mlaNames.get(ac.id) ?? null, { kind: "now" }))),
    corporations: corporations.map((c, i) => {
      const head = byLevel(corpReps[i], "local_body_head", c.id)[0];
      return {
        id: c.id,
        icon: "building" as const,
        title: localizeFact(c.name),
        caption: head
          ? liveCopy.memberOf(liveCopy.roles.mayor, localize(head.person.name))
          : joinParts([countText(liveCopy.counts.wards, c.ward_count), liveCopy.memberOf(liveCopy.roles.mayor, liveCopy.notAddedYet)]),
        href: routes.place(placeSlug(c)),
      };
    }),
  };
}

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
