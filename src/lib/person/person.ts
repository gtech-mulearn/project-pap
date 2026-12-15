import { factValue, officeTermRange, pick } from "@/lib/api/format";
import { LOK_SABHA_SUFFIX } from "@/lib/api/slugs";
import { getPerson, getPlace, listPeople, placeIndex } from "@/lib/api/services";
import type { LangMap } from "@/lib/api/types";
import type { PersonOverview } from "./person.types";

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

/** The person pages built so far: sitting MLAs (13) and MPs (14). */
const LEVELS = ["mla", "mp"] as const;

async function findOfficeWhere(match: (person: { id: string; slug?: string }) => boolean) {
  for (const level of LEVELS) {
    const office = (await listPeople(level)).find((item) => match(item.person));
    if (office) return office;
  }
  return null;
}

/** A sitting MLA's or MP's office row, found by the slug the API gives the person. */
export function findOffice(slug: string) {
  return findOfficeWhere((person) => person.slug === slug);
}

/** The same, by slug or API id ("pap-person:…"): the old /candidate/ addresses used either. */
export function findOfficeByKey(key: string) {
  return findOfficeWhere((person) => person.slug === key || person.id === key);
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

/**
 * The overview of a sitting MLA or MP, found by the slug the API gives them.
 * shortcut: current MLAs and MPs only; local heads get their own pages (15).
 */
export async function loadPersonOverview(slug: string): Promise<PersonOverview | null> {
  const office = await findOffice(slug);
  if (!office) return null;
  const isMp = office.level === "mp";

  const [person, seat, assemblyCount] = await Promise.all([
    getPerson(office.person.id),
    getPlace(office.place.id),
    isMp ? countAssemblySeats(office.place.id) : null,
  ]);
  if (!person) return null;

  const name: LangMap = Object.fromEntries(
    Object.entries(person.name).map(([lang, fact]) => [lang, factValue(fact) ?? undefined]),
  );
  // An MP's own page has no MP above it; an MLA's names the MP of the Lok Sabha seat around it.
  const mp = isMp ? null : (seat?.representatives.find((rep) => rep.level === "mp" && rep.is_current !== false) ?? null);
  // The v5 place page serves a Lok Sabha seat at "<slug>-lok-sabha".
  const seatSlug = seat?.slug ? (isMp ? `${seat.slug}${LOK_SABHA_SUFFIX}` : seat.slug) : null;

  return {
    id: office.person.id,
    slug,
    level: isMp ? "mp" : "mla",
    name: pick(name, "en") ? name : office.person.name,
    photo: person.photo ?? office.person.photo ?? null,
    party: pick(factValue(office.party)?.short_name, "en"),
    seat: { name: office.place.name ?? {}, slug: seatSlug },
    term: splitTerm(officeTermRange(office.term, factValue(office.start_on), office.end_on)),
    lokSabha: isMp ? { name: office.place.name ?? {} } : seat?.lok_sabha_seat?.name ? { name: seat.lok_sabha_seat.name } : null,
    mp: mp
      ? {
          name: mp.person.name,
          slug: mp.person.slug ?? null,
          photo: mp.person.photo ?? null,
          party: pick(factValue(mp.party)?.short_name, "en"),
        }
      : null,
    // The MP ladder shows assembly seats instead of local bodies.
    localBodyCount: isMp ? null : (seat?.summary.local_body_count ?? null),
    localBodyCounts: isMp ? {} : (seat?.summary.local_body_counts ?? {}),
    assemblyCount,
    declarationAdded: person.coverage.affidavits === "available" && person.affidavits.length > 0,
    promisesAdded: person.coverage.promises === "available",
    promiseCount: person.coverage.promises === "available" ? (seat?.summary.promise_count ?? null) : null,
    sourceCount: countSources(person),
    projectCount: person.coverage.works === "available" ? (seat?.summary.work_count ?? null) : null,
  };
}
