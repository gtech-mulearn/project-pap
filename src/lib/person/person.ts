import { awaitsCheck, factValue, officeTermRange, pick } from "@/lib/api/format";
import { LOK_SABHA_SUFFIX, wardSlug } from "@/lib/api/slugs";
import { countWorks, getPerson, getPlace, listChildPlaces, listManifestos, listPeople, listProposedWorks, listWorks, officeHoldersByKey, placeIndex } from "@/lib/api/services";
import type { LangMap, Level, ManifestoApi, Office, PersonDetail, PersonListItem, PlaceDetail, Representative, Work } from "@/lib/api/types";
import { districtOf, localBodyIdOf, localBodyTypeOf, officeRole, placeName, theirManifestos, wardNumberOf } from "@/lib/api/adapters/common";
import { isExecutiveLevel, isSeatOffice, officesInOrder } from "@/lib/api/adapters/offices";
import { portfolioLabel } from "@/data/departments";
import { committeeLabel, roleLabel } from "@/data/live-copy";
import { partyAwaitsCheck, partyFromApi } from "@/data/parties";
import { partySlugs } from "@/lib/party/page";
import { isLocalHead, isWardOffice, officeOf } from "./office";
import { OFFICE_FUND, ownWorks } from "./project-summary";

export { officeOf } from "./office";
import type { CurrentOffice, PersonLink, PersonOverview } from "./person.types";

/** Every distinct `source` id on the facts inside a value (a fact is any object with a claim_id), first seen first. */
export function sourceIds(value: unknown, found = new Set<string>()): string[] {
  if (Array.isArray(value)) value.forEach((item) => sourceIds(item, found));
  else if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.claim_id === "string" && typeof record.source === "string") found.add(record.source);
    Object.values(record).forEach((item) => sourceIds(item, found));
  }
  return [...found];
}

export function countSources(value: unknown): number {
  return sourceIds(value).length;
}

/** "2025–2030" → { start: "2025", end: "2030" }; "2024" → { start: "2024", end: null }. */
function splitTerm(range: string | null) {
  const [start, end] = range?.split("–") ?? [];
  return start ? { start, end: end ?? null } : null;
}

/**
 * Every office a person holds now (`is_current`), from GET /people/{id} `offices`: `main`, the one the page is for,
 * first. Each is read from its own row only; a seat's `portfolio` is left out, as it could name another office.
 * A local body head's own ward office is left out too: a head is a councillor first, not the holder of a second office.
 */
export function currentOffices(person: Pick<PersonDetail, "offices" | "sources">, main: Office): CurrentOffice[] {
  const isMain = (o: Office) => o.level === main.level && o.role === main.role && o.place.id === main.place.id && !o.committee === !main.committee;
  const isHeadsWard = (o: Office) => main.level === "local_body_head" && o.level === "ward_member" && !o.committee;
  const others = officesInOrder(person.offices).filter((o) => o.is_current && !isMain(o) && !isHeadsWard(o));
  const titles = new Map(person.sources?.map((card) => [card.id, card.title]));
  return [main, ...others].map((o) => {
    const portfolio = isExecutiveLevel(o.level) ? o.portfolio : null;
    return {
      level: o.level,
      role: isSeatOffice(o) ? officeRole({ level: o.level, role: o.role, for_place: o.place }) : roleLabel(o.role),
      place: o.committee ? committeeLabel(o.committee) : placeName(o.place, o.place.type),
      start: factValue(o.start_on),
      term: splitTerm(officeTermRange(o.term, factValue(o.start_on), o.end_on)),
      portfolio: portfolioLabel(factValue(portfolio)),
      sources: sourceIds([o.start_on, portfolio, o.party]).map((id) => ({ id, title: titles.get(id) ?? null })),
      startSourceId: o.start_on?.source ?? null,
      awaiting: { start: awaitsCheck(o.start_on), portfolio: awaitsCheck(portfolio) },
    };
  });
}

/**
 * The seat levels with v6 person pages: sitting MLAs (13) and MPs (14), then local body heads (15) and ward members
 * (15b). A head is also a ward member: the head page comes first.
 */
const SEAT_LEVELS = ["mla", "mp"] as const;
const ALL_LEVELS = [...SEAT_LEVELS, "local_body_head", "ward_member"] as const;

/**
 * The office a person page shows, by the person's slug or API ID (GET /people/{key}, #46), at one of `levels`; null
 * when nobody in office has that key, or when two or more people in office share the slug (the page then answers
 * "Which person?").
 */
async function findOfficeAt(key: string, levels: readonly Level[]) {
  const rows = (await officeHoldersByKey(key)).filter((row) => levels.includes(row.level as Level));
  if (new Set(rows.map((row) => row.person.id)).size > 1) return null;
  return rows[0] ?? null;
}

/** A sitting MLA's or MP's office row (the tabs are theirs only). */
export function findOffice(slug: string) {
  return findOfficeAt(slug, SEAT_LEVELS);
}

/** The same, local body offices too: the old /candidate/ addresses used a slug or an API id ("pap-person:…"). */
export function findOfficeByKey(key: string) {
  return findOfficeAt(key, ALL_LEVELS);
}

type SeatOffice = { level: string; place: { id: string }; person: { id: string } };

/**
 * Whether their seat may hold works of theirs that name no proposer: the works from their office's fund there are not
 * all proposed by them. Two counts instead of the seat's whole list (#227).
 */
async function seatMayAddWorks({ level, place, person }: SeatOffice): Promise<boolean> {
  const seat = { place: place.id, fund: OFFICE_FUND[level] };
  const [all, theirs] = await Promise.all([countWorks(seat), countWorks({ ...seat, proposedBy: person.id })]);
  return all === undefined || all !== theirs;
}

/**
 * A sitting MLA's or MP's own works (`ownWorks`), each once: those they proposed, which may have no place on record
 * (#192), and those in their seat that name no proposer.
 */
export async function loadOwnWorks(office: SeatOffice): Promise<Work[]> {
  const [proposed, seat] = await Promise.all([
    listProposedWorks(office.person.id),
    seatMayAddWorks(office).then((may) => (may ? listWorks(office.place.id) : null)),
  ]);
  const unnamed = seat?.works.filter((work) => !work.proposed_by) ?? [];
  return ownWorks([...proposed, ...unnamed], office.level, office.person.id);
}

/** How many works `loadOwnWorks` lists; the list itself is read only when the API's counts cannot say (#227). */
async function countOwnWorks(office: SeatOffice): Promise<number> {
  const [proposed, seatMayAdd] = await Promise.all([
    // An MP's are MP fund works only (`ownWorks`).
    countWorks({ proposedBy: office.person.id, fund: office.level === "mp" ? OFFICE_FUND.mp : undefined }),
    seatMayAddWorks(office),
  ]);
  return proposed === undefined || seatMayAdd ? (await loadOwnWorks(office)).length : proposed;
}

/** The assembly seats inside a Lok Sabha seat: GET /places?parent=; null when none. */
async function countAssemblySeats(lokSabhaId: string): Promise<number | null> {
  const children = await listChildPlaces(lokSabhaId);
  return children.filter((p) => p.type === "assembly_constituency").length || null;
}

/** The assembly seats with a sitting MLA on record, from GET /people?place=&level=mla rows; each seat counts once. */
export function countMlas(rows: Pick<PersonListItem, "place" | "is_current">[]): number {
  return new Set(rows.filter((row) => row.is_current !== false).map((row) => row.place.id)).size;
}

/**
 * Whether a seat's local bodies are loaded: some are on record, or the coverage register says the list is complete
 * ("available"), so that its 0 is a real 0. No register entry means not added yet.
 */
export function hasLocalBodies(seat: { summary: Pick<PlaceDetail["summary"], "local_body_count">; coverage?: PlaceDetail["coverage"] }): boolean {
  return (
    seat.summary.local_body_count > 0 ||
    Boolean(seat.coverage?.some((entry) => entry.dataset === "local_bodies" && entry.state === "available"))
  );
}

/** A representative row as the ladder links it. */
function personLink(rep: Representative): PersonLink {
  const party = factValue(rep.party);
  return {
    name: rep.person.name,
    slug: rep.person.slug ?? null,
    photo: rep.person.photo ?? null,
    party: party ? partyFromApi(party) : null,
    partyAwaiting: partyAwaitsCheck(rep.party),
  };
}

/** The MLA of a local body's one assembly seat, with that seat; null when it spans several (Kochi spans 4). */
async function localBodyMla(body: PlaceDetail): Promise<PersonOverview["mla"]> {
  const [only, ...more] = body.assembly_seats;
  if (!only || more.length) return null;
  const rep = body.representatives.find((r) => r.level === "mla" && r.for_place.id === only.id && r.is_current !== false);
  if (!rep) return null;
  const { byId } = await placeIndex();
  return { ...personLink(rep), seat: { name: only.name ?? {}, slug: byId.get(only.id)?.slug ?? null } };
}

/**
 * The overview of a sitting MLA, MP, local body head or ward member, found by the slug the API gives them, or by
 * their API id when that slug is shared by several people (as their links then use it).
 * shortcut: current office holders only.
 */
export async function loadPersonOverview(slug: string): Promise<PersonOverview | null> {
  const office = await findOfficeByKey(slug);
  const level = office && officeOf(office);
  if (!office || !level) return null;
  const isMp = level === "mp";
  const isHead = isLocalHead(level);
  const isWard = isWardOffice(level);
  const isLocal = isHead || isWard;
  // A ward member's page reads their local body, as a head's does.
  const placeId = isWard ? localBodyIdOf(office.place.id) : office.place.id;

  const [person, seat, assemblyCount, mlaCount, manifestos, slugs, projectCount] = await Promise.all([
    getPerson(office.person.id),
    getPlace(placeId),
    isMp ? countAssemblySeats(office.place.id) : null,
    isMp ? listPeople("mla", undefined, undefined, office.place.id).then(countMlas).catch(() => null) : null,
    listManifestos(undefined),
    partySlugs(),
    // The same works as the Projects tab lists; a failed load only hides the number, and the tab itself says it failed.
    isLocal ? null : countOwnWorks(office).then((count) => count || null, () => null),
  ]);
  if (!person) return null;
  const mla = isLocal && seat ? await localBodyMla(seat) : null;
  // A head is a councillor first: their own ward in the same local body.
  const wardId = isWard
    ? office.place.id
    : isHead
      ? person.offices.find((o) => o.level === "ward_member" && o.is_current && o.place.id.startsWith(`${placeId}/`))?.place.id
      : undefined;
  const headRep = isWard
    ? seat?.representatives.find((rep) => rep.level === "local_body_head" && rep.is_current !== false && isLocalHead(rep.role))
    : undefined;

  const name: LangMap = Object.fromEntries(
    Object.entries(person.name).map(([lang, fact]) => [lang, factValue(fact) ?? undefined]),
  );
  // An MP's own page has no MP above it; an MLA's or head's names the MP of the Lok Sabha seat around them.
  const mp = isMp ? null : (seat?.representatives.find((rep) => rep.level === "mp" && rep.is_current !== false) ?? null);
  const party = factValue(office.party);
  // The place page serves a Lok Sabha seat at "<slug>-lok-sabha".
  const seatSlug = seat?.slug ? (isMp ? `${seat.slug}${LOK_SABHA_SUFFIX}` : seat.slug) : null;

  return {
    id: office.person.id,
    slug,
    level,
    name: pick(name, "en") ? name : office.person.name,
    photo: person.photo ?? office.person.photo ?? null,
    party: party ? partyFromApi(party) : null,
    partySlug: slugs.get(party?.id ?? "") ?? null,
    seat: { name: office.place.name ?? factValue(seat?.name) ?? {}, slug: seatSlug },
    term: splitTerm(officeTermRange(office.term, factValue(office.start_on), office.end_on)),
    offices: currentOffices(person, office),
    lokSabha: isMp ? { name: office.place.name ?? {} } : seat?.lok_sabha_seat?.name ? { name: seat.lok_sabha_seat.name } : null,
    mp: mp ? personLink(mp) : null,
    mla,
    head: headRep && isLocalHead(headRep.role) ? { ...personLink(headRep), level: headRep.role } : null,
    district: isLocal && seat ? districtOf(seat) : null,
    localBodyType: isLocal ? localBodyTypeOf(placeId) : null,
    wardCount: isHead ? (seat?.summary.ward_count ?? null) : null,
    ward: wardId ? wardNumberOf(wardId) : null,
    wardSlug: wardId && seat?.slug ? wardSlug(seat.slug, wardId) : null,
    // The MP ladder shows assembly seats instead of local bodies; a local body office's shows its own ladder.
    localBodyCount: isMp || isLocal ? null : (seat?.summary.local_body_count ?? null),
    localBodyCounts: isMp || isLocal ? {} : (seat?.summary.local_body_counts ?? {}),
    localBodiesAdded: !isMp && !isLocal && seat !== null && hasLocalBodies(seat),
    assemblyCount,
    mlaCount,
    declarationAdded: Boolean(person.declaration) || (person.coverage.affidavits === "available" && person.affidavits.length > 0),
    // Coverage flags count only a person's own manifestos and works they proposed, so the tabs read the records instead.
    ...promiseTotals(theirManifestos(person, manifestos)),
    sourceCount: person.sources ? person.sources.length : countSources(person),
    projectCount,
    awaiting: {
      name: Object.values(person.name).some((fact) => awaitsCheck(fact)),
      party: partyAwaitsCheck(office.party),
      // The term is worked out from the office's start date (the only fact behind it).
      term: awaitsCheck(office.start_on),
    },
  };
}

function promiseTotals(manifestos: ManifestoApi[]) {
  const count = manifestos.reduce((n, m) => n + m.promise_count, 0);
  return { promisesAdded: count > 0, promiseCount: count || null };
}
