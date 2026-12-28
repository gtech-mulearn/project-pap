import { routes } from "@/lib/routes";
import { partyFromApi } from "@/data/parties";
import { liveCopy } from "@/data/live-copy";
import type { PersonRecord, PlaceRecord, ProjectRecord, SearchRecord, SourceSearchRecord } from "@/data/search";
import type { Localized } from "@/lib/i18n";
import { factValue, localize, localizeFact } from "../format";
import { placeSlug } from "../slugs";
import { listPeople, placeIndex, search, sharedPersonSlugs } from "../services";
import type { LangMap, Level, SearchHit, SearchRole } from "../types";
import { levelLabel, officeAvatar, personHref, officeRole, placeHref, placeName, localBodyIdOf } from "./common";
import { isSeatLevel, SEAT_LEVELS } from "./offices";

/**
 * 02 Search results from GET /search. People, places, works (the project page) and source records are shown;
 * promises, parties, fronts and elections have no page on the site yet, so they are left out of the list.
 * A person hit carries their current offices (`roles`), party and portrait, so no person detail is read: one failed
 * GET /people/{id} can never empty the list, and a role is never guessed. No current office → "Not in office now".
 */
export const MIN_QUERY_LENGTH = 2;

/** The search's text for a seat office: "Councillor, Ward 40, Thrikkakara Municipality". */
function roleCaption(role: SearchRole, index: Awaited<ReturnType<typeof placeIndex>>): Localized {
  const name = officeRole({ level: role.level as Level, role: role.role, for_place: role.place });
  const where = placeName(role.place, role.place.type);
  const lb = role.place.type === "ward" ? index.byId.get(localBodyIdOf(role.place.id)) : undefined;
  const at = lb ? { en: `${where.en}, ${localizeFact(lb.name).en}`, ml: `${where.ml}, ${localizeFact(lb.name).ml}` } : where;
  return { en: `${name.en}, ${at.en}`, ml: `${name.ml}, ${at.ml}` };
}

/** A person's row from what the search (or a people list) says about them now. */
function personRecord(
  person: { id: string; name: LangMap; slug?: string | null; photo?: string | null },
  roles: SearchRole[],
  index: Awaited<ReturnType<typeof placeIndex>>,
  shared: ReadonlySet<string>,
): PersonRecord {
  const seat = roles
    .filter((r): r is SearchRole & { level: Level } => isSeatLevel(r.level))
    .sort((x, y) => SEAT_LEVELS.indexOf(x.level) - SEAT_LEVELS.indexOf(y.level))[0];
  return {
    kind: "person",
    id: person.id,
    // The role picks the local office's page (chairperson, councillor, member…); no seat → the person route by ID.
    href: seat ? personHref(person, { level: seat.level, role: seat.role, is_current: true }, shared) : routes.person(person.id),
    initials: seat ? officeAvatar(seat.role) : "—",
    photo: person.photo ?? null,
    party: partyFromApi(seat?.party ?? null),
    label: seat ? levelLabel(seat.level, seat.place.id) : liveCopy.person.notInOffice,
    title: localize(person.name),
    caption: seat ? roleCaption(seat, index) : liveCopy.person.notInOffice,
    keywords: [],
  };
}

function placeRecord(h: SearchHit, index: Awaited<ReturnType<typeof placeIndex>>): PlaceRecord | null {
  const subtype = h.subtype ?? "";
  let href: string | undefined;
  let caption = liveCopy.placeTypes[subtype] ?? liveCopy.localBody;
  if (subtype === "ward") {
    href = placeHref(h.id, "ward", index.byId);
    const lb = index.byId.get(localBodyIdOf(h.id));
    if (lb) caption = localize(lb.name?.value);
  } else {
    const item = index.byId.get(h.id);
    href = item ? routes.place(placeSlug(item)) : undefined;
    if (item?.type === "local_body") caption = liveCopy.localBodyTypes[item.local_body_type ?? ""] ?? liveCopy.localBody;
  }
  if (!href) return null; // A place the site cannot open (not in the place index, e.g. the state) is not listed.
  return {
    kind: "place",
    id: h.id,
    href,
    icon: subtype === "local_body" ? "building" : subtype === "lok_sabha_constituency" ? "landmark" : "pin",
    label: liveCopy.placeTypes[subtype] ?? liveCopy.localBody,
    title: subtype === "ward" ? placeName({ name: h.name, number: null }, "ward") : localize(h.name),
    caption,
    keywords: [],
  };
}

/** Results in the API's order of relevance (people, places, then source records, as the results page groups them). */
export async function loadSearch(query: string): Promise<SearchRecord[]> {
  if (query.trim().length < MIN_QUERY_LENGTH) return [];
  const [hits, index] = await Promise.all([search(query.trim()), placeIndex()]);
  const shared = await sharedPersonSlugs(hits.map((h) => (h.type === "person" ? h.slug : null)));
  const people = hits.filter((h) => h.type === "person").map((h) => personRecord(h, h.roles ?? [], index, shared));
  const places = hits.filter((h) => h.type === "place").flatMap((h) => placeRecord(h, index) ?? []);
  const sources: SourceSearchRecord[] = hits
    .filter((h) => h.type === "source" && h.slug)
    .map((h) => ({
      kind: "source",
      id: h.id,
      href: routes.record(h.slug!),
      icon: "doc",
      label: liveCopy.search.sourceLabel,
      title: localize(h.name),
      caption: liveCopy.source.types[h.subtype ?? ""] ?? { en: h.subtype ?? "", ml: h.subtype ?? "" },
      keywords: [],
    }));
  const projects: ProjectRecord[] = hits
    .filter((h) => h.type === "work")
    .map((h) => ({
      kind: "project",
      id: h.id,
      href: routes.project(h.id),
      icon: "building",
      label: liveCopy.search.projectLabel,
      title: localize(h.name),
      caption: liveCopy.search.projectLabel,
      keywords: [],
    }));
  return [...people, ...places, ...projects, ...sources];
}

/** Suggestions in the API's own order of relevance (places and people mixed), for the Home search box. */
export async function loadSuggestions(query: string): Promise<SearchRecord[]> {
  const q = query.trim();
  if (q.length === 0) return [];
  const index = await placeIndex();
  if (q.length < MIN_QUERY_LENGTH) return loadByInitial(q, index);
  const hits = await search(q);
  const shared = await sharedPersonSlugs(hits.map((h) => (h.type === "person" ? h.slug : null)));
  return hits.flatMap<SearchRecord>((h) =>
    h.type === "person" ? personRecord(h, h.roles ?? [], index, shared) : h.type === "place" ? (placeRecord(h, index) ?? []) : [],
  );
}

const startsWord = (name: string | undefined, letter: string) =>
  !!name && name.toLocaleLowerCase().split(/[\s.]+/).some((word) => word.startsWith(letter));

/**
 * One letter: GET /search needs two ("q needs at least 2 characters"), so the first letter is matched here against
 * places and the MPs, MLAs and local body heads in office, read from the same cached lists the pages use: a word of
 * the English or Malayalam name starting with it. shortcut: ward members (hundreds) are left to the API from 2 letters.
 */
async function loadByInitial(
  letter: string,
  index: Awaited<ReturnType<typeof placeIndex>>,
): Promise<SearchRecord[]> {
  const l = letter.toLocaleLowerCase();
  const holders = (await Promise.all((["mp", "mla", "local_body_head"] as const).map((level) => listPeople(level)))).flat();
  const named = (map: LangMap | null | undefined) => startsWord(map?.en, l) || startsWord(map?.ml, l);
  const matched = holders.filter((o) => o.is_current && named(o.person.name));
  const shared = await sharedPersonSlugs(matched.map((o) => o.person.slug));
  const places = [...index.lokSabha, ...index.assembly, ...index.localBodies]
    .filter((p) => named(p.name?.value))
    .flatMap((p) => placeRecord({ id: p.id, type: "place", subtype: p.type, name: p.name?.value ?? {}, slug: p.slug, score: 0, url: null }, index) ?? []);
  const people = matched.map((o) =>
      personRecord(o.person, [{ level: o.level, role: o.role, place: o.place, party: factValue(o.party), portfolio: null, start_on: null }], index, shared),
    );
  return [...places, ...people];
}
