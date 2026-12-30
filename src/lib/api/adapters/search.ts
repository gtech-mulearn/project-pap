  import { routes } from "@/lib/routes";
import { partyFromApi } from "@/data/parties";
import { liveCopy } from "@/data/live-copy";
import type { PersonRecord, PlaceRecord, SearchCounts, SearchRecord } from "@/data/search";
import type { Lang, Localized } from "@/lib/i18n";
import { both, factValue, localize, localizeFact } from "../format";
import { placeSlug } from "../slugs";
import { getMapConfig, getPinWards, listParties, listPeople, placeIndex, search, sharedPersonSlugs } from "../services";
import type { LangMap, Level, PartyListItem, SearchHit, SearchRole } from "../types";
import { levelLabel, officeAvatar, personHref, officeRole, placeHref, placeName, localBodyIdOf, topicLabel } from "./common";
import { isSeatLevel, SEAT_LEVELS } from "./offices";

/**
 * 02 Search results from GET /search: every kind with a page is shown (people, places, parties and fronts, promises,
 * works as projects, source records). Elections have no page yet, so they are left out (#115).
 * A person hit carries their current offices (`roles`), party and portrait, so no person detail is read: one failed
 * GET /people/{id} can never empty the list, and a role is never guessed. No current office → "Not in office now".
 */
export const MIN_QUERY_LENGTH = 2;
/** The most hits GET /search gives at once; it shares them between the kinds. */
const RESULTS_LIMIT = 100;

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

/** The kind each API type is shown as; null = no page to open yet. */
const KIND_OF: Record<SearchHit["type"], SearchRecord["kind"] | null> = {
  person: "person",
  place: "place",
  party: "party",
  promise: "promise",
  work: "project",
  source: "source",
  election: null, // the results page is #115
};

/** A party's or front's row. The search has only its short name; the full one, in both languages, is in GET /parties. */
function partyRecord(h: SearchHit, parties: PartyListItem[]): SearchRecord | null {
  if (!h.slug) return null;
  const label = h.id.startsWith("pap-front:") ? liveCopy.search.frontLabel : liveCopy.search.partyLabel;
  const short = localize(h.name);
  const title = localize(parties.find((p) => p.id === h.id)?.name, short);
  const caption = (lang: Lang) => (title[lang] === short[lang] ? label[lang] : `${short[lang]} · ${label[lang]}`);
  return { kind: "party", id: h.id, href: routes.party(h.slug), icon: "ballot", label, title, caption: both(caption), keywords: [] };
}

/**
 * A promise's row: its text (in its manifesto's language), whose it is and its topic.
 * shortcut: the search does not name the issuer, so it is read from the ID ("…#pap-party:in/inc@en#194"); a person's
 * promise has no name here. Use the hit's own issuer when the API sends one.
 */
function promiseRecord(h: SearchHit, parties: PartyListItem[]): SearchRecord {
  const label = liveCopy.search.promiseLabel;
  const issuer = parties.find((p) => h.id.includes(`#${p.id}@`));
  const about = [label, issuer && localize(issuer.short_name), topicLabel({ code: h.subtype, label: null })];
  return {
    kind: "promise",
    id: h.id,
    href: routes.promiseById(h.id),
    icon: "ballot",
    label,
    title: localize(h.name),
    caption: both((lang) => about.flatMap((part) => part?.[lang] || []).join(" · ")),
    keywords: [],
  };
}

function projectRecord(h: SearchHit): SearchRecord {
  const label = liveCopy.search.projectLabel;
  return { kind: "project", id: h.id, href: routes.project(h.id), icon: "building", label, title: localize(h.name), caption: label, keywords: [] };
}

function sourceRecord(h: SearchHit): SearchRecord | null {
  if (!h.slug) return null;
  return {
    kind: "source",
    id: h.id,
    href: routes.record(h.slug),
    icon: "doc",
    label: liveCopy.search.sourceLabel,
    title: localize(h.name),
    caption: liveCopy.source.types[h.subtype ?? ""] ?? { en: h.subtype ?? "", ml: h.subtype ?? "" },
    keywords: [],
  };
}

const PIN = /^[1-9]\d{2} ?\d{3}$/;

/**
 * The wards of a PIN code, or null when the query is not one or the API's PIN search is off or cannot be asked: then
 * the words are searched as usual. `message` is the API's own when it knows no ward for the PIN.
 */
async function loadPin(query: string): Promise<{ results: PlaceRecord[]; message?: Localized } | null> {
  if (!PIN.test(query)) return null;
  const config = await getMapConfig().catch(() => null);
  if (!config?.pin_search) return null;
  const [{ wards, message }, index] = await Promise.all([getPinWards(query.replace(" ", "")), placeIndex()]);
  const results = wards.flatMap(
    (w) =>
      placeRecord({ id: w.id, type: "place", subtype: "ward", name: w.name ?? liveCopy.ward(w.number), slug: null, score: 0, url: null }, index) ?? [],
  );
  return { results, message: message ? localize(message) : undefined };
}

/**
 * The rows in the API's order of relevance (the page groups them by kind), and how many records of each kind match.
 * A PIN code gives its wards; `message` says why when it has none.
 */
export async function loadSearch(query: string): Promise<{ results: SearchRecord[]; counts: SearchCounts; message?: Localized }> {
  const counts: SearchCounts = { person: 0, place: 0, party: 0, promise: 0, project: 0, source: 0 };
  if (query.trim().length < MIN_QUERY_LENGTH) return { results: [], counts };
  const pin = await loadPin(query.trim());
  if (pin) return { ...pin, counts: { ...counts, place: pin.results.length } };
  const [{ data: hits, meta }, index] = await Promise.all([search(query.trim(), RESULTS_LIMIT), placeIndex()]);
  const [shared, parties] = await Promise.all([
    sharedPersonSlugs(hits.map((h) => (h.type === "person" ? h.slug : null))),
    // Only names: without them a party keeps its short one and a promise shows no issuer.
    hits.some((h) => h.type === "party" || h.type === "promise") ? listParties().catch(() => []) : [],
  ]);
  const toRecord: Record<SearchRecord["kind"], (h: SearchHit) => SearchRecord | null> = {
    person: (h) => personRecord(h, h.roles ?? [], index, shared),
    place: (h) => placeRecord(h, index),
    party: (h) => partyRecord(h, parties),
    promise: (h) => promiseRecord(h, parties),
    project: projectRecord,
    source: sourceRecord,
  };

  const matches = meta.counts as Partial<Record<SearchHit["type"], number>> | undefined;
  const results: SearchRecord[] = [];
  for (const [type, kind] of Object.entries(KIND_OF) as [SearchHit["type"], SearchRecord["kind"] | null][]) {
    if (!kind) continue;
    const found = hits.filter((h) => h.type === type);
    const rows = found.flatMap((h) => toRecord[kind](h) ?? []);
    results.push(...rows);
    // A hit the site cannot open (the state, say) is not listed, so it is not counted either.
    counts[kind] = Math.max(matches?.[type] ?? 0, found.length) - (found.length - rows.length);
  }
  return { results, counts };
}

/** Suggestions in the API's own order of relevance (places and people mixed), for the Home search box. */
export async function loadSuggestions(query: string): Promise<SearchRecord[]> {
  const q = query.trim();
  if (q.length === 0) return [];
  const pin = await loadPin(q);
  if (pin) return pin.results;
  const index = await placeIndex();
  if (q.length < MIN_QUERY_LENGTH) return loadByInitial(q, index);
  const { data: hits } = await search(q);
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
