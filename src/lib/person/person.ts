import { factValue, officeTermRange, pick } from "@/lib/api/format";
import { LOK_SABHA_SUFFIX } from "@/lib/api/slugs";
import { getPerson, getPlace, listPeople, placeIndex } from "@/lib/api/services";
import type { LangMap, Level, PlaceDetail, Representative } from "@/lib/api/types";
import type { Office } from "@/lib/routes";
import { isLocalHead } from "./office";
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

/** The seat levels with v6 person pages: sitting MLAs (13) and MPs (14); local body heads (15) come last. */
const SEAT_LEVELS = ["mla", "mp"] as const;
const ALL_LEVELS = [...SEAT_LEVELS, "local_body_head"] as const;

async function findOfficeWhere(
  match: (person: { id: string; slug?: string }) => boolean,
  levels: readonly Level[] = SEAT_LEVELS,
) {
  for (const level of levels) {
    const office = (await listPeople(level)).find((item) => match(item.person));
    if (office) return office;
  }
  return null;
}

/** A sitting MLA's or MP's office row, found by the slug the API gives the person (the tabs are theirs only). */
export function findOffice(slug: string) {
  return findOfficeWhere((person) => person.slug === slug);
}

/** The same, by slug or API id ("pap-person:…"), local body heads too: the old /candidate/ addresses used either. */
export function findOfficeByKey(key: string) {
  return findOfficeWhere((person) => person.slug === key || person.id === key, ALL_LEVELS);
}

/** The v6 page office of an office row: mla, mp, or a local body head's role; null for anyone else. */
export function officeOf(row: { level: string; role: string }): Office | null {
  if (row.level === "mla" || row.level === "mp") return row.level;
  return row.level === "local_body_head" && isLocalHead(row.role) ? row.role : null;
}

/**
 * The assembly seats inside a Lok Sabha seat (the MP ladder's "7 MLAs"); null when none are known.
 * shortcut: reads every assembly seat (14 in the pilot), because no list links them to their Lok Sabha seat; ask the
 * API for that link when the seats grow.
 */
async function countAssemblySeats(lokSabhaId: string): Promise<number | null> {
  const { assembly } = await placeIndex();
  const seats = await Promise.all(assembly.map((item) => getPlace(item.id)));
  return seats.filter((seat) => seat?.lok_sabha_seat?.id === lokSabhaId).length || null;
}

/** A representative row as the ladder links it. */
function personLink(rep: Representative): PersonLink {
  return {
    name: rep.person.name,
    slug: rep.person.slug ?? null,
    photo: rep.person.photo ?? null,
    party: pick(factValue(rep.party)?.short_name, "en"),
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
 * The overview of a sitting MLA, MP or local body head, found by the slug the API gives them.
 * shortcut: current office holders only.
 */
export async function loadPersonOverview(slug: string): Promise<PersonOverview | null> {
  const office = await findOfficeWhere((person) => person.slug === slug, ALL_LEVELS);
  const level = office && officeOf(office);
  if (!office || !level) return null;
  const isMp = level === "mp";
  const isHead = isLocalHead(level);

  const [person, seat, assemblyCount] = await Promise.all([
    getPerson(office.person.id),
    getPlace(office.place.id),
    isMp ? countAssemblySeats(office.place.id) : null,
  ]);
  if (!person) return null;
  const mla = isHead && seat ? await localBodyMla(seat) : null;
  // A head is a councillor first: their own ward in the same local body.
  const ward = isHead
    ? (person.offices.find((o) => o.level === "ward_member" && o.is_current && o.place.id.startsWith(`${office.place.id}/`))
        ?.place.number ?? null)
    : null;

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
    seat: { name: office.place.name ?? {}, slug: seatSlug },
    term: splitTerm(officeTermRange(office.term, factValue(office.start_on), office.end_on)),
    lokSabha: isMp ? { name: office.place.name ?? {} } : seat?.lok_sabha_seat?.name ? { name: seat.lok_sabha_seat.name } : null,
    mp: mp ? personLink(mp) : null,
    mla,
    wardCount: isHead ? (seat?.summary.ward_count ?? null) : null,
    ward,
    // The MP ladder shows assembly seats instead of local bodies; a head's shows wards.
    localBodyCount: isMp || isHead ? null : (seat?.summary.local_body_count ?? null),
    localBodyCounts: isMp || isHead ? {} : (seat?.summary.local_body_counts ?? {}),
    assemblyCount,
    declarationAdded: person.coverage.affidavits === "available" && person.affidavits.length > 0,
    promisesAdded: person.coverage.promises === "available",
    promiseCount: person.coverage.promises === "available" ? (seat?.summary.promise_count ?? null) : null,
    sourceCount: countSources(person),
    projectCount: person.coverage.works === "available" ? (seat?.summary.work_count ?? null) : null,
  };
}
