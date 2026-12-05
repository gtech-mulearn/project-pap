import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { partyStyle, partyFromApi } from "@/data/parties";
import type { AssemblyConstituency, LocalBodyPlace, Place, Ward } from "@/data/places";
import { placeCopy } from "@/data/places";
import { electionName, electionQuery, termRange, type ElectionOption } from "@/data/browse";
import { liveCopy, wardRoleFor } from "@/data/live-copy";
import { awaitsCheck, factValue, formatPaise, localize, localizeFact, officeTermRange } from "../format";
import { placeSlug, wardSlug } from "../slugs";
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
  listPeople,
  placeIndex,
} from "../services";
import type { Funds, Loans, PlaceDetail, PlaceListItem, Representative } from "../types";
import {
  byLevel,
  chainEntry,
  countText,
  emptyChainEntry,
  joinParts,
  localBodyFacts,
  personRow,
  placeName,
  type ChainEntry,
} from "./common";

/**
 * /places/[slug] and /wards/[slug] from the API. Returns the same view data as the mock places (data/places.ts),
 * so AssemblyConstituencyView, LocalBodyView and WardView render it unchanged. null = no such place (404).
 * Throws ApiError when the API fails; the page shows the error instead of any sample data.
 */

const kindOfLocalBody: Record<string, "municipality" | "corporation" | "panchayat"> = {
  mty: "municipality",
  mcorp: "corporation",
  gp: "panchayat",
};

/**
 * `election` (from `?election=`, Lok Sabha page only): a Lok Sabha option shows that term's MP in the chain; an
 * Assembly option shows that term's MLAs in the assembly list. "Who represents" stays as now (a later step).
 */
export async function loadPlace(slug: string, election: ElectionOption | null = null): Promise<Place | null> {
  const item = await findPlaceBySlug(slug);
  if (!item) return null;
  const detail = await getPlace(item.id);
  if (!detail) return null;

  switch (item.type) {
    case "lok_sabha_constituency":
      return { kind: "lok-sabha", place: await lokSabhaView(detail, slug, election) };
    case "assembly_constituency":
      return { kind: "assembly", place: await assemblyView(detail, slug) };
    case "local_body":
      return { kind: kindOfLocalBody[detail.local_body_type ?? ""] ?? "municipality", place: await localBodyView(detail, slug) };
    default:
      return null;
  }
}

/**
 * MLA caption of an assembly row: "MLA: V.E Abdul Gafoor · 6 local bodies". With a past term (`range`):
 * "MLA 2021–2026: P Rajeeve · 6 local bodies", or "No official record yet" when the API has no one for it.
 */
function assemblyRowCaption(ac: PlaceListItem, mlaName: Localized | null, range?: string): Localized {
  const mla = range
    ? liveCopy.memberOf(liveCopy.election.roleInTerm(liveCopy.roles.mla, range), mlaName ?? liveCopy.election.noOfficialRecord)
    : liveCopy.memberOf(liveCopy.roles.mla, mlaName ?? liveCopy.notAddedYet);
  // 0 means none loaded yet (seats outside the first pilot), not "no local bodies".
  const bodies =
    ac.local_body_count > 0
      ? countText(liveCopy.counts.localBodies, ac.local_body_count)
      : liveCopy.memberOf(liveCopy.localBodies, liveCopy.notAddedYet);
  return joinParts([mla, bodies]);
}

/**
 * MLA name per assembly seat ID (one /people request for all seats): the current MLAs, or with an Assembly
 * `election` the MLAs of that term (`term` equal to the election year; several in one seat are joined in API order).
 */
export async function mlaNamesBySeat(election: ElectionOption | null = null): Promise<Map<string, Localized>> {
  if (!election) {
    const mlas = await listPeople("mla");
    return new Map(mlas.filter((m) => m.is_current).map((m) => [m.place.id, localize(m.person.name)]));
  }
  const q = electionQuery(election);
  const names = new Map<string, Localized>();
  for (const m of (await listPeople("mla", q.electionType, q.tenure)).filter((m) => m.term === q.term)) {
    const name = localize(m.person.name);
    const prev = names.get(m.place.id);
    names.set(m.place.id, prev ? { en: `${prev.en}, ${name.en}`, ml: `${prev.ml}, ${name.ml}` } : name);
  }
  return names;
}

export function assemblyRow(ac: PlaceListItem, mlaName: Localized | null, range?: string) {
  return {
    id: ac.id,
    icon: "pin" as const,
    title: localizeFact(ac.name),
    caption: assemblyRowCaption(ac, mlaName, range),
    href: routes.place(placeSlug(ac)),
  };
}

async function lokSabhaView(detail: PlaceDetail, slug: string, election: ElectionOption | null): Promise<AssemblyConstituency> {
  const assemblyElection = election?.type === "ac_general" ? election : null;
  const lsQuery = election?.type === "pc_general" ? electionQuery(election) : null;
  const range = election ? termRange(election.year) : undefined;
  const [seats, mlaNames, termReps] = await Promise.all([
    listChildPlaces(detail.id),
    mlaNamesBySeat(assemblyElection),
    // A Lok Sabha option: that term's MP(s) for the chain (one request more than "Now", whose MP comes with the place).
    lsQuery ? getRepresentatives(detail.id, "mp", lsQuery.electionType, lsQuery.tenure) : null,
  ]);
  const name = localizeFact(detail.name);
  const mp = byLevel(detail.representatives, "mp", detail.id)[0];
  const assembly = seats.filter((s) => s.type === "assembly_constituency");

  // Chain MP pill(s): now, or the chosen Lok Sabha term's ("Lok Sabha 2019–2024 · Kottayam"), in API order.
  let mpChain: ChainEntry[];
  if (lsQuery && termReps && range) {
    const rows = termReps.filter((r) => r.level === "mp" && r.term === lsQuery.term);
    mpChain =
      rows.length > 0
        ? rows.map((r) => ({
            ...chainEntry(r, true),
            label: joinParts([liveCopy.election.roleInTerm(liveCopy.levels.mp, range), placeName(r.for_place, r.for_place.type)]),
          }))
        : [{ ...emptyChainEntry("MP", liveCopy.election.roleInTerm(liveCopy.levels.mp, range)), name: liveCopy.election.noOfficialRecord }];
  } else {
    mpChain = [mp ? chainEntry(mp, true) : emptyChainEntry("MP", liveCopy.levels.mp)];
  }

  return {
    slug,
    name,
    hero: {
      eyebrow: liveCopy.placeTypes.lok_sabha_constituency,
      summary: joinParts([
        ...(detail.number !== null ? [liveCopy.constituencyNo(detail.number)] : []),
        countText(liveCopy.counts.assembly, assembly.length),
        countText(liveCopy.counts.localBodies, detail.summary.local_body_count),
      ]),
      facts: [],
    },
    notice: election ? liveCopy.election.showing(electionName(election), termRange(election.year)) : undefined,
    chain: [
      ...mpChain,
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
    localBodies: assembly.map((ac) => assemblyRow(ac, mlaNames.get(ac.id) ?? null, assemblyElection ? range : undefined)),
    projects: {
      icon: "rupee",
      title: liveCopy.projects.mpFund,
      caption: worksCaption(detail),
      href: routes.projectsIn(slug),
    },
  };
}

function worksCaption(detail: PlaceDetail): Localized {
  const n = detail.summary.work_count;
  return n > 0 ? countText(liveCopy.counts.works, n) : liveCopy.projects.notAdded;
}

async function assemblyView(detail: PlaceDetail, slug: string): Promise<AssemblyConstituency> {
  const pc = detail.lok_sabha_seat;
  const [children, pcSeats] = await Promise.all([listChildPlaces(detail.id), pc ? listChildPlaces(pc.id) : Promise.resolve([])]);
  const name = localizeFact(detail.name);
  const reps = detail.representatives;
  const mp = byLevel(reps, "mp")[0];
  const mla = byLevel(reps, "mla", detail.id)[0];
  const localBodies = children.filter((c) => c.type === "local_body");
  const pcAssembly = pcSeats.filter((s) => s.type === "assembly_constituency").length;

  const summary: Localized[] = [];
  if (detail.number !== null) summary.push(liveCopy.constituencyNo(detail.number));
  if (pc && pcAssembly > 0) summary.push(liveCopy.oneOfIn(pcAssembly, placeName(pc)));

  return {
    slug,
    name,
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
    people: [mla, mp].filter((r): r is Representative => !!r).map(personRow),
    localBodiesTitle: liveCopy.localBodies,
    localBodies: localBodies.map((lb) => ({
      id: lb.id,
      icon: "building" as const,
      title: localizeFact(lb.name),
      caption: liveCopy.localBodyTypes[lb.local_body_type ?? ""] ?? liveCopy.localBody,
      href: routes.place(placeSlug(lb)),
    })),
    projects: {
      icon: "building",
      title: liveCopy.projects.title(name),
      caption: worksCaption(detail),
      href: routes.projectsIn(slug),
    },
  };
}

/**
 * Funds and debt rows: the latest year's fund positions and the loans as published, or "Not added yet" (an empty
 * answer means not loaded, not "no money"). The "?" mark shows on figures not yet checked by a second person.
 */
function moneyRows(funds: Funds, loans: Loans): LocalBodyPlace["funds"]["rows"] {
  const rows: LocalBodyPlace["funds"]["rows"] = [];
  const latestYear = Math.max(...funds.positions.map((p) => p.financial_year_start));
  for (const p of funds.positions.filter((x) => x.financial_year_start === latestYear)) {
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
  if (rows.length === 0) rows.push({ id: "funds", label: liveCopy.funds.funds, value: liveCopy.notAddedYet });

  rows.push(
    loans.debt
      ? {
          id: "loans",
          label: liveCopy.funds.loans,
          value: { en: formatPaise(loans.debt.outstanding_paise, "en"), ml: formatPaise(loans.debt.outstanding_paise, "ml") },
          awaitingVerification: loans.loans.some((l) => awaitsCheck(l.outstanding_paise)),
        }
      : { id: "loans", label: liveCopy.funds.loans, value: liveCopy.notAddedYet },
  );
  return rows;
}

async function localBodyView(detail: PlaceDetail, slug: string): Promise<LocalBodyPlace> {
  const type = detail.local_body_type ?? "";
  const [wards, composition, funds, loans, index] = await Promise.all([
    getWards(detail.id),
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

  const chain: ChainEntry[] = [];
  if (mp) chain.push(chainEntry(mp));
  // One MLA pill only when the body lies in one assembly seat (a corporation spans several: none, as Figma 06).
  if (mlas.length === 1) chain.push(chainEntry(mlas[0]));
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
    slug,
    name,
    header: { eyebrow: liveCopy.localBodyEyebrows[type] ?? liveCopy.localBody, summary: joinParts(summary) },
    chain,
    parent: seat ? { name: localizeFact(seat.name), href: routes.place(placeSlug(seat)) } : undefined,
    peopleTitle: liveCopy.whoHeads[type] ?? liveCopy.whoRepresents(name),
    people: head ? [personRow(head)] : [],
    peopleNote: liveCopy.localBodyNote,
    wards:
      wards.length > 0
        ? {
            title: liveCopy.wards,
            rows: wards.map((w) => {
              const member = w.member ? localize(w.member.name) : liveCopy.notAddedYet;
              const party = w.member ? partyStyle(partyFromApi(w.party)).short : null;
              const who = liveCopy.memberOf(wardRole, member);
              return {
                id: w.id,
                icon: "pin" as const,
                title: liveCopy.ward(w.number),
                caption: party ? { en: `${who.en} · ${party}`, ml: `${who.ml} · ${party}` } : who,
                href: routes.ward(wardSlug(slug, w.number)),
              };
            }),
          }
        : undefined,
    funds: { title: liveCopy.funds.title, rows: moneyRows(funds, loans) },
  };
}

export async function loadWard(slug: string): Promise<Ward | null> {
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
  const seats = detail.assembly_seats;
  const seat = seats.length === 1 ? index.byId.get(seats[0].id) : undefined;

  const summary: Localized[] = [lbName];
  for (const s of seats) summary.push(liveCopy.assemblyName(placeName(s)));
  if (detail.lok_sabha_seat) summary.push(liveCopy.lokSabhaName(placeName(detail.lok_sabha_seat)));

  const chain: ChainEntry[] = [];
  if (mp) chain.push(chainEntry(mp));
  if (mlas.length === 1) chain.push(chainEntry(mlas[0]));
  if (head) chain.push(chainEntry(head));
  chain.push(member ? chainEntry(member, true) : emptyChainEntry("—", name));

  return {
    slug,
    name,
    header: { eyebrow: liveCopy.placeTypes.ward, summary: joinParts(summary) },
    chain,
    parents: [
      ...(seat ? [{ name: localizeFact(seat.name), href: routes.place(placeSlug(seat)) }] : []),
      { name: lbName, href: routes.place(placeSlug(localBody)) },
    ],
    peopleTitle: liveCopy.whoRepresents(name),
    peopleIntro: liveCopy.peopleIntro,
    people: [member, head, ...mlas, mp].filter((r): r is Representative => !!r).map(personRow),
  };
}
