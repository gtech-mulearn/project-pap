import { awaitsCheck, factValue, officeTermRange, pick } from "@/lib/api/format";
import { LOK_SABHA_SUFFIX } from "@/lib/api/slugs";
import { getPerson, getPlace, listChildPlaces, listManifestos, listPeople, placeIndex, sharedPersonSlugs } from "@/lib/api/services";
import type { LangMap, Level, ManifestoApi, PlaceDetail, Representative } from "@/lib/api/types";
import { localBodyIdOf, localBodyTypeOf, theirManifestos, wardNumberOf } from "@/lib/api/adapters/common";
import { partySlugs } from "@/lib/party/page";
import { isLocalHead, isWardOffice, officeOf } from "./office";

export { officeOf } from "./office";
import type { PersonLink, PersonOverview } from "./person.types";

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

/** "2026–2031" → { start: "2026", end: "2031" }. */
function splitTerm(range: string | null) {
  const [start, end] = range?.split("–") ?? [];
  return start && end ? { start, end } : null;
}

/**
 * The seat levels with v6 person pages: sitting MLAs (13) and MPs (14), then local body heads (15) and ward members
 * (15b). A head is also a ward member: the head page comes first.
 */
const SEAT_LEVELS = ["mla", "mp"] as const;
const ALL_LEVELS = [...SEAT_LEVELS, "local_body_head", "ward_member"] as const;

async function findOfficeWhere(
  match: (person: { id: string; slug?: string }) => boolean,
  levels: readonly Level[] = SEAT_LEVELS,
) {
  // All levels at once: one after another cost a slow round trip per level (the page reads them all anyway).
  const lists = await Promise.all(levels.map((level) => listPeople(level)));
  return lists.flat().find((item) => match(item.person)) ?? null;
}

/** A sitting MLA's or MP's office row, found by the slug the API gives the person (the tabs are theirs only). */
export function findOffice(slug: string) {
  return findOfficeWhere((person) => person.slug === slug);
}

/** The same, by slug or API id ("pap-person:…"), local body offices too: the old /candidate/ addresses used either. */
export function findOfficeByKey(key: string) {
  return findOfficeWhere((person) => person.slug === key || person.id === key, ALL_LEVELS);
}

/** The assembly seats inside a Lok Sabha seat (the MP ladder's "7 MLAs"): GET /places?parent=; null when none. */
async function countAssemblySeats(lokSabhaId: string): Promise<number | null> {
  const children = await listChildPlaces(lokSabhaId);
  return children.filter((p) => p.type === "assembly_constituency").length || null;
}

/** A representative row as the ladder links it. */
function personLink(rep: Representative): PersonLink {
  return {
    name: rep.person.name,
    slug: rep.person.slug ?? null,
    photo: rep.person.photo ?? null,
    party: pick(factValue(rep.party)?.short_name, "en"),
    partyAwaiting: awaitsCheck(rep.party),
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
  const office = await findOfficeWhere((person) => person.slug === slug || person.id === slug, ALL_LEVELS);
  const level = office && officeOf(office);
  if (!office || !level || (office.person.id !== slug && (await sharedPersonSlugs()).has(slug))) return null;
  const isMp = level === "mp";
  const isHead = isLocalHead(level);
  const isWard = isWardOffice(level);
  const isLocal = isHead || isWard;
  // A ward member's page reads their local body, as a head's does.
  const placeId = isWard ? localBodyIdOf(office.place.id) : office.place.id;

  const [person, seat, assemblyCount, manifestos, slugs] = await Promise.all([
    getPerson(office.person.id),
    getPlace(placeId),
    isMp ? countAssemblySeats(office.place.id) : null,
    listManifestos(undefined),
    partySlugs(),
  ]);
  if (!person) return null;
  const mla = isLocal && seat ? await localBodyMla(seat) : null;
  // A head is a councillor first: their own ward in the same local body.
  const ward = isWard
    ? wardNumberOf(office.place.id)
    : isHead
      ? (person.offices.find((o) => o.level === "ward_member" && o.is_current && o.place.id.startsWith(`${placeId}/`))
          ?.place.number ?? null)
      : null;
  const headRep = isWard
    ? seat?.representatives.find((rep) => rep.level === "local_body_head" && rep.is_current !== false && isLocalHead(rep.role))
    : undefined;

  const name: LangMap = Object.fromEntries(
    Object.entries(person.name).map(([lang, fact]) => [lang, factValue(fact) ?? undefined]),
  );
  // An MP's own page has no MP above it; an MLA's or head's names the MP of the Lok Sabha seat around them.
  const mp = isMp ? null : (seat?.representatives.find((rep) => rep.level === "mp" && rep.is_current !== false) ?? null);
  // The v5 place page serves a Lok Sabha seat at "<slug>-lok-sabha".
  const seatSlug = seat?.slug ? (isMp ? `${seat.slug}${LOK_SABHA_SUFFIX}` : seat.slug) : null;

  return {
    id: office.person.id,
    slug,
    level,
    name: pick(name, "en") ? name : office.person.name,
    photo: person.photo ?? office.person.photo ?? null,
    party: pick(factValue(office.party)?.short_name, "en"),
    partySlug: slugs.get(factValue(office.party)?.id ?? "") ?? null,
    seat: { name: office.place.name ?? factValue(seat?.name) ?? {}, slug: seatSlug },
    term: splitTerm(officeTermRange(office.term, factValue(office.start_on), office.end_on)),
    lokSabha: isMp ? { name: office.place.name ?? {} } : seat?.lok_sabha_seat?.name ? { name: seat.lok_sabha_seat.name } : null,
    mp: mp ? personLink(mp) : null,
    mla,
    head: headRep && isLocalHead(headRep.role) ? { ...personLink(headRep), level: headRep.role } : null,
    localBodyType: isLocal ? localBodyTypeOf(placeId) : null,
    wardCount: isHead ? (seat?.summary.ward_count ?? null) : null,
    ward,
    // The MP ladder shows assembly seats instead of local bodies; a local body office's shows its own ladder.
    localBodyCount: isMp || isLocal ? null : (seat?.summary.local_body_count ?? null),
    localBodyCounts: isMp || isLocal ? {} : (seat?.summary.local_body_counts ?? {}),
    assemblyCount,
    declarationAdded: Boolean(person.declaration) || (person.coverage.affidavits === "available" && person.affidavits.length > 0),
    // Coverage flags count only a person's own manifestos and works they proposed, so the tabs read the records instead.
    ...promiseTotals(theirManifestos(person, manifestos)),
    sourceCount: person.sources ? person.sources.length : countSources(person),
    projectCount: seat?.summary.work_count || null,
    awaiting: {
      name: Object.values(person.name).some((fact) => awaitsCheck(fact)),
      party: awaitsCheck(office.party),
      // The term is worked out from the office's start date (the only fact behind it).
      term: awaitsCheck(office.start_on),
    },
  };
}

function promiseTotals(manifestos: ManifestoApi[]) {
  const count = manifestos.reduce((n, m) => n + m.promise_count, 0);
  return { promisesAdded: count > 0, promiseCount: count || null };
}
