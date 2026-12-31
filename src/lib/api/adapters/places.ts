import { cache } from "react";
import { mapLocalized, t, type Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { partyFromApi, partyText } from "@/data/parties";
import type { AssemblyConstituency, LocalBodyPlace, LokSabhaPlace, Place, Ward } from "@/data/places";
import { placeCopy } from "@/data/places";
import { liveCopy, wardRoleFor } from "@/data/live-copy";
import { ownWorks } from "@/lib/person/project-summary";
import { awaitsCheck, factValue, formatPaise, localize, localizeFact, officeTermRange } from "../format";
import { currentWards, placeSlug, wardSlug } from "../slugs";
import {
  findPlaceBySlug,
  findWardBySlug,
  getComposition,
  getFunds,
  getLoans,
  getPlace,
  getRepresentatives,
  getWards,
  listChildPlaces,
  listWorks,
  placeIndex,
  sharedPersonSlugs,
} from "../services";
import type { CoverageEntry, ElectionView, Funds, Loans, PlaceDetail, Representative, Work } from "../types";
import {
  assemblyRow,
  byLevel,
  chainEntry,
  countText,
  coverageText,
  districtOf,
  FUND_DATASETS,
  emptyChainEntry,
  joinParts,
  localBodyFacts,
  mlaNamesBySeat,
  mlaPart,
  officeStart,
  ofTerm,
  personHref,
  personRow,
  placeName,
  type ChainEntry,
} from "./common";

/**
 * /place/[slug] and /ward/[slug] from the API, as the view data in data/places.ts. null = no such place (404).
 * Throws ApiError when the API fails; the page shows the error.
 */

const kindOfLocalBody: Record<string, "municipality" | "corporation" | "panchayat"> = {
  mty: "municipality",
  mcorp: "corporation",
  gp: "panchayat",
};

/**
 * `view` (the 03 election filter, Lok Sabha page only): a Lok Sabha election shows that term's MP in the chain; an
 * Assembly election shows that term's MLAs in the assembly list. "Who represents" stays as now (a later step).
 */
export async function loadPlace(
  slug: string,
  view: ElectionView = { kind: "now" },
  /** The term an assembly seat shows (V6 term menu, 05p). */
  seatView: ElectionView = { kind: "now" },
): Promise<Place | null> {
  const item = await findPlaceBySlug(slug);
  if (!item) return null;
  const detail = await getPlace(item.id);
  if (!detail) return null;

  switch (item.type) {
    case "lok_sabha_constituency":
      return { kind: "lok-sabha", place: await lokSabhaView(detail, slug, view) };
    case "assembly_constituency":
      return { kind: "assembly", place: await assemblyView(detail, slug, seatView) };
    case "local_body":
      return { kind: kindOfLocalBody[detail.local_body_type ?? ""] ?? "municipality", place: await localBodyView(detail, slug) };
    default:
      return null;
  }
}

/** The chain's MP pill(s): now, or a Lok Sabha term's ("Lok Sabha 2019 · Kottayam"), in the API's order. */
function mpChain(current: Representative | undefined, termReps: Representative[], view: ElectionView): ChainEntry[] {
  switch (view.kind) {
    case "lok_sabha": {
      const label = liveCopy.election.roleInTerm(liveCopy.levels.mp, view.year);
      const rows = ofTerm(termReps, "mp", view.query.term);
      if (rows.length === 0) return [{ ...emptyChainEntry("MP", label), name: liveCopy.election.noOfficialRecord }];
      return rows.map((r) => ({ ...chainEntry(r, true), label: joinParts([label, placeName(r.for_place, r.for_place.type)]) }));
    }
    default:
      return [current ? chainEntry(current, true) : emptyChainEntry("MP", liveCopy.levels.mp)];
  }
}

/**
 * Election notes, each on the section whose data comes from the chosen election ("now": none). "Who represents"
 * always shows today's MP, so it is labelled current.
 */
function electionNotices(view: ElectionView): LokSabhaPlace["notices"] {
  switch (view.kind) {
    case "now":
      return undefined;
    case "lok_sabha":
      return {
        chain: liveCopy.election.chainMp(liveCopy.election.name(view.kind, view.year)),
        people: liveCopy.election.currentMp,
      };
    case "assembly":
      return {
        people: liveCopy.election.currentMp,
        localBodies: liveCopy.election.showing(liveCopy.election.name(view.kind, view.year)),
      };
  }
}

async function lokSabhaView(detail: PlaceDetail, slug: string, view: ElectionView): Promise<LokSabhaPlace> {
  const [seats, mlaNames, termReps] = await Promise.all([
    listChildPlaces(detail.id),
    mlaNamesBySeat(view),
    // A Lok Sabha election: that term's MP(s) for the chain (one request more than "Now", whose MP comes with the place).
    view.kind === "lok_sabha"
      ? getRepresentatives(detail.id, "mp", view.query.electionType, view.query.tenure)
      : Promise.resolve<Representative[]>([]),
  ]);
  const name = localizeFact(detail.name);
  const mp = byLevel(detail.representatives, "mp", detail.id)[0];
  const assembly = seats.filter((s) => s.type === "assembly_constituency");

  return {
    id: detail.id,
    slug,
    name,
    nameAwaiting: awaitsCheck(detail.name),
    district: districtOf(detail),
    hero: {
      eyebrow: liveCopy.placeTypes.lok_sabha_constituency,
      summary: joinParts([
        ...(detail.number !== null ? [liveCopy.constituencyNo(detail.number)] : []),
        countText(liveCopy.counts.assembly, assembly.length),
        countText(liveCopy.counts.localBodies, detail.summary.local_body_count),
      ]),
      facts: [],
    },
    notices: electionNotices(view),
    chain: [
      ...mpChain(mp, termReps, view),
      {
        avatar: String(assembly.length),
        label: liveCopy.levels.mla,
        name: countText(liveCopy.counts.mlas, assembly.length),
        href: `#${placeCopy.localBodiesAnchor}`,
      },
    ],
    peopleTitle: liveCopy.whoRepresents(name),
    people: mp ? [personRow(mp)] : [],
    localBodiesTitle: liveCopy.assemblyConstituencies,
    localBodies: assembly.map((ac) => assemblyRow(ac, mlaPart(mlaNames.get(ac.id) ?? null, view))),
    projects: mp
      ? { icon: "rupee", title: liveCopy.projects.mpFund, caption: worksCaption(detail), href: `${personHref(mp.person, mp)}/projects` }
      : undefined,
    results: seatResults(detail.id),
  };
}

const seatResults = (seat: string) => ({
  id: "results",
  icon: "ballot" as const,
  title: mapLocalized((lang) => t(lang, "results.title")),
  caption: mapLocalized((lang) => t(lang, "results.caption")),
  href: routes.results({ place: seat }),
});

/** Datasets behind a place's works (v1.2 coverage codes). */
const WORK_DATASETS = ["works_mla_fund", "works_mp_fund", "works_local_plan", "works_other_schemes", "works_state_budget"];

function worksCaption(detail: PlaceDetail): Localized {
  const n = detail.summary.work_count;
  return n > 0 ? countText(liveCopy.counts.works, n) : coverageText(detail.coverage, WORK_DATASETS, liveCopy.projects.notAdded);
}

/**
 * An assembly seat's works, whoever's they are (#47): opens the list of the seat's works. Names the MP only when every
 * work is the MP's.
 */
function seatWorks(detail: PlaceDetail, slug: string, name: Localized, works: Work[], mp: Representative | undefined): AssemblyConstituency["projects"] {
  const href = routes.projects({ place: slug });
  if (mp && works.length > 0 && ownWorks(works, "mp", mp.person.id).length === works.length) {
    const count = countText(liveCopy.counts.works, works.length);
    return { icon: "rupee", title: liveCopy.projects.mpFundIn(name), caption: liveCopy.projects.byMp(count, localize(mp.person.name)), href };
  }
  return { icon: "building", title: liveCopy.projects.title(name), caption: worksCaption(detail), href };
}

/**
 * `view` (the seat's term menu, 05p): an Assembly election shows that term's MLA(s) in "Who represents"; the chain
 * stays on the people in office now. Other views show the seat as now.
 */
async function assemblyView(detail: PlaceDetail, slug: string, view: ElectionView): Promise<AssemblyConstituency> {
  const pc = detail.lok_sabha_seat;
  const [children, pcSeats, termReps, works] = await Promise.all([
    listChildPlaces(detail.id),
    pc ? listChildPlaces(pc.id) : Promise.resolve([]),
    view.kind === "assembly"
      ? getRepresentatives(detail.id, "mla", view.query.electionType, view.query.tenure)
      : Promise.resolve<Representative[]>([]),
    // Without the works the card still counts them, and names nobody.
    listWorks(detail.id).then((all) => all.works, () => []),
  ]);
  const name = localizeFact(detail.name);
  const reps = detail.representatives;
  const mp = byLevel(reps, "mp")[0];
  const mla = byLevel(reps, "mla", detail.id)[0];
  const localBodies = children.filter((c) => c.type === "local_body");
  const people = view.kind === "assembly" ? ofTerm(termReps, "mla", view.query.term) : [mla, mp].filter((r): r is Representative => !!r);
  const pcAssembly = pcSeats.filter((s) => s.type === "assembly_constituency").length;

  const summary: Localized[] = [];
  if (detail.number !== null) summary.push(liveCopy.constituencyNo(detail.number));
  if (pc && pcAssembly > 0) summary.push(liveCopy.oneOfIn(pcAssembly, placeName(pc)));

  return {
    id: detail.id,
    slug,
    name,
    nameAwaiting: awaitsCheck(detail.name),
    district: districtOf(detail),
    hero: {
      eyebrow: liveCopy.placeTypes.assembly_constituency,
      summary: joinParts(summary),
      facts: [
        ...localBodyFacts(detail.summary.local_body_counts),
        ...(detail.summary.ward_count > 0 ? [countText(liveCopy.counts.wards, detail.summary.ward_count)] : []),
      ],
    },
    chain: [
      ...(mp ? [chainEntry(mp)] : []),
      mla ? chainEntry(mla, true) : emptyChainEntry("ML", { en: `${liveCopy.levels.mla.en} · ${name.en}`, ml: `${liveCopy.levels.mla.ml} · ${name.ml}` }),
      // No local bodies loaded yet: no count pill (a "0" would read as "none exist").
      ...(localBodies.length > 0
        ? [
            {
              avatar: String(localBodies.length),
              label: liveCopy.localBodies,
              name: countText(liveCopy.counts.localBodies, localBodies.length),
              href: `#${placeCopy.localBodiesAnchor}`,
            },
          ]
        : []),
    ],
    peopleTitle: liveCopy.whoRepresents(name),
    people: people.map((r) => personRow(r)),
    missing: people.some((r) => r.level === "mla") ? undefined : liveCopy.memberOf(liveCopy.roles.mla, liveCopy.notAddedYet),
    localBodiesTitle: liveCopy.localBodies,
    localBodies: localBodies.map((lb) => ({
      id: lb.id,
      icon: "building" as const,
      title: localizeFact(lb.name),
      awaiting: awaitsCheck(lb.name),
      caption: liveCopy.localBodyTypes[lb.local_body_type ?? ""] ?? liveCopy.localBody,
      href: routes.place(placeSlug(lb)),
    })),
    projects: seatWorks(detail, slug, name, works, mp),
    results: seatResults(detail.id),
  };
}

/**
 * Funds and debt rows: the latest year's fund positions (each fund's newest statement, `is_latest`) and the loans as
 * published, or "Not added yet" (an empty answer means not loaded, not "no money"). The "?" mark shows on figures not
 * yet checked by a second person.
 */
function moneyRows(funds: Funds, loans: Loans, coverage: CoverageEntry[] | undefined): LocalBodyPlace["funds"]["rows"] {
  const rows: LocalBodyPlace["funds"]["rows"] = [];
  const latest = funds.positions.filter((p) => p.is_latest);
  const latestYear = Math.max(...latest.map((p) => p.financial_year_start));
  for (const p of latest.filter((x) => x.financial_year_start === latestYear)) {
    // The most advanced published figure: released, else sanctioned, else allocated (MLA funds publish no release).
    const [fact, verb] = p.released_paise
      ? [p.released_paise, liveCopy.funds.released]
      : p.sanctioned_paise
        ? [p.sanctioned_paise, liveCopy.funds.sanctioned]
        : [p.allocated_paise, liveCopy.funds.allocated];
    const paise = factValue(fact);
    const fy = `${p.financial_year_start}-${String((p.financial_year_start + 1) % 100).padStart(2, "0")}`;
    const fund = localize(p.fund.name);
    rows.push({
      id: p.id,
      label: { en: `${fund.en}, ${fy}`, ml: `${fund.ml}, ${fy}` },
      value: paise === null ? liveCopy.notAddedYet : { en: `${formatPaise(paise, "en")} ${verb.en}`, ml: `${formatPaise(paise, "ml")} ${verb.ml}` },
      awaitingVerification: awaitsCheck(fact),
    });
  }
  if (rows.length === 0) {
    rows.push({ id: "funds", label: liveCopy.funds.funds, value: coverageText(coverage, FUND_DATASETS, liveCopy.notAddedYet) });
  }

  rows.push(
    loans.debt?.outstanding_paise != null
      ? {
          id: "loans",
          label: liveCopy.funds.loans,
          value: { en: formatPaise(loans.debt.outstanding_paise, "en"), ml: formatPaise(loans.debt.outstanding_paise, "ml") },
          awaitingVerification: loans.loans.some((l) => awaitsCheck(l.outstanding_paise)),
        }
      : { id: "loans", label: liveCopy.funds.loans, value: coverageText(coverage, ["local_body_loans"], liveCopy.notAddedYet) },
  );
  return rows;
}

async function localBodyView(detail: PlaceDetail, slug: string): Promise<LocalBodyPlace> {
  const type = detail.local_body_type ?? "";
  const [wards, composition, funds, loans, index] = await Promise.all([
    getWards(detail.id).then(currentWards),
    getComposition(detail.id),
    getFunds(detail.id),
    getLoans(detail.id),
    placeIndex(),
  ]);
  const name = localizeFact(detail.name);
  const reps = detail.representatives;
  const mp = byLevel(reps, "mp")[0];
  const mlas = byLevel(reps, "mla");
  const head = byLevel(reps, "local_body_head", detail.id)[0];
  const seats = detail.assembly_seats;
  const seat = seats.length === 1 ? index.byId.get(seats[0].id) : undefined;
  const wardRole = wardRoleFor(type);
  const typeLabel = liveCopy.localBodyTypes[type] ?? liveCopy.localBody;

  const summary: Localized[] = [];
  const councilRange = officeTermRange(composition?.term); // "2025-2030" → "2025–2030"
  if (councilRange) summary.push(type === "gp" ? liveCopy.panchayatTerm(councilRange) : liveCopy.councilTerm(councilRange));
  summary.push(countText(liveCopy.counts.wards, wards.length));
  if (seats.length === 1) summary.push(liveCopy.inAssembly(placeName(seats[0])));
  else if (seats.length > 1) summary.push(liveCopy.spansAssembly(seats.length));

  const shared = await sharedPersonSlugs([head?.person.slug]);
  const chain: ChainEntry[] = [];
  if (mp) chain.push(chainEntry(mp));
  // Every MLA the API lists: a body spanning several assembly seats has one per seat, in the API's order (#68).
  chain.push(...mlas.map((mla) => chainEntry(mla)));
  chain.push(head ? chainEntry(head, true) : emptyChainEntry("—", { en: `${typeLabel.en} · ${name.en}`, ml: `${typeLabel.ml} · ${name.ml}` }));
  if (wards.length > 0) {
    chain.push({
      avatar: String(wards.length),
      label: liveCopy.wards,
      name: countText(type === "gp" ? liveCopy.counts.members : liveCopy.counts.councillors, wards.length),
      href: `#${placeCopy.wardsAnchor}`,
    });
  }

  return {
    id: detail.id,
    slug,
    name,
    nameAwaiting: awaitsCheck(detail.name),
    district: districtOf(detail),
    nameMlMissing: !detail.name?.value?.ml,
    header: { eyebrow: liveCopy.localBodyEyebrows[type] ?? liveCopy.localBody, summary: joinParts(summary) },
    chain,
    parent: seat ? { name: localizeFact(seat.name), href: routes.place(placeSlug(seat)) } : undefined,
    peopleTitle: liveCopy.whoHeads[type] ?? liveCopy.whoRepresents(name),
    people: head ? [personRow(head, shared)] : [],
    peopleNote: liveCopy.localBodyNote,
    wards:
      wards.length > 0
        ? {
            title: liveCopy.wards,
            rows: wards.flatMap((w) => {
              const address = wardSlug(slug, w.id);
              if (!address) return [];
              const member = w.member ? localize(w.member.name) : liveCopy.notAddedYet;
              const party = w.member ? partyText(partyFromApi(w.party)) : null;
              const who = liveCopy.memberOf(wardRole, member);
              return [{
                id: w.id,
                icon: "pin" as const,
                title: liveCopy.ward(w.number),
                caption: party ? { en: `${who.en} · ${party.en}`, ml: `${who.ml} · ${party.ml}` } : who,
                href: routes.ward(address),
              }];
            }),
          }
        : undefined,
    funds: { title: liveCopy.funds.title, rows: moneyRows(funds, loans, detail.coverage) },
  };
}

export const loadWard = cache(async (slug: string): Promise<Ward | null> => {
  const found = await findWardBySlug(slug);
  if (!found) return null;
  const { localBody, ward } = found;
  const [detail, index] = await Promise.all([getPlace(ward.id), placeIndex()]);
  if (!detail) return null;

  const reps = detail.representatives;
  const mp = byLevel(reps, "mp")[0];
  const mlas = byLevel(reps, "mla");
  const head = byLevel(reps, "local_body_head")[0];
  const member = byLevel(reps, "ward_member", ward.id)[0];
  const name = detail.name ? localizeFact(detail.name) : liveCopy.ward(ward.number);
  const lbName = localizeFact(localBody.name);
  const number = liveCopy.ward(ward.number);
  const seats = detail.assembly_seats;
  const seat = seats.length === 1 ? index.byId.get(seats[0].id) : undefined;

  const summary: Localized[] = [lbName];
  for (const s of seats) summary.push(liveCopy.assemblyName(placeName(s)));
  if (detail.lok_sabha_seat) summary.push(liveCopy.lokSabhaName(placeName(detail.lok_sabha_seat)));

  const shared = await sharedPersonSlugs([head?.person.slug]);
  const chain: ChainEntry[] = [];
  if (mp) chain.push(chainEntry(mp));
  if (mlas.length === 1) chain.push(chainEntry(mlas[0]));
  if (head) chain.push(chainEntry(head, false, shared));
  chain.push(member ? chainEntry(member, true) : emptyChainEntry("—", name));

  return {
    id: detail.id,
    slug,
    name,
    pageTitle: mapLocalized((lang) => `${detail.name ? `${name[lang]} (${number[lang]})` : number[lang]}, ${lbName[lang]}`),
    nameAwaiting: awaitsCheck(detail.name),
    district: districtOf(detail),
    // A named ward keeps its number in view: "Ward 33 / PALARIVATTAM".
    header: { eyebrow: detail.name ? number : liveCopy.placeTypes.ward, summary: joinParts(summary) },
    chain,
    parents: [
      ...(seat ? [{ name: localizeFact(seat.name), href: routes.place(placeSlug(seat)) }] : []),
      { name: lbName, href: routes.place(placeSlug(localBody)) },
    ],
    peopleTitle: liveCopy.whoRepresents(name),
    peopleIntro: liveCopy.peopleIntro,
    twoSeats: seats.length === 2 && mlas.length === 2,
    people: [member, head, ...mlas, mp].filter((r): r is Representative => !!r).map((r) => ({ ...personRow(r, shared), start: officeStart(r) })),
  };
});
