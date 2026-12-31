import "server-only"; // a browser file that reaches this one fails the build
import { cache } from "react";
import { z } from "zod";
import { ApiError, apiGet, apiGetAll, apiGetEnvelope, apiGetOrNull } from "./client";
import { apiPlaceSlug, findWard, parseWardSlug, placeForSlug } from "./slugs";
import type { WorkRating } from "@/lib/reader";
import {
  changeApi,
  composition,
  contestDetail,
  contestListItem,
  contributionApi,
  declaration,
  declarationSummary,
  funds,
  loans,
  manifestoApi,
  manifestoDetailApi,
  observation,
  overview,
  partyDetail,
  partyListItem,
  personDetail,
  personListItem,
  pinWards,
  placeDetail,
  placeListItem,
  promiseApi,
  promiseRecordApi,
  representative,
  searchHit,
  sourceRecordApi,
  wardRow,
  work,
  workDepartment,
  workDetail,
  type Observation,
  type Level,
  type PersonDetail,
  type PeopleElectionFilter,
  type PersonListItem,
  type PlaceListItem,
  type PlaceType,
} from "./types";

/**
 * One function per endpoint of the PAP API v1 that the site uses. Each is wrapped in React `cache`, so a page and its
 * generateMetadata share one request. IDs are passed exactly as the API returned them: place IDs go into the path as
 * they are (docs §4); other IDs are percent-encoded.
 * Not used, because the docs say they are not built: `?on=` history (501) and search paging (`offset`).
 */

type Query = Parameters<typeof apiGet>[1];

/** The client's calls, with the endpoint's schema (types.ts): an answer of another shape is logged. */
const get = <T>(schema: z.ZodType<T>, path: string, query?: Query) => apiGet<T>(path, query, { schema });
const getOrNull = <T>(schema: z.ZodType<T>, path: string) => apiGetOrNull<T>(path, undefined, { schema });
const getEnvelope = <T>(schema: z.ZodType<T>, path: string, query?: Query) => apiGetEnvelope<T>(path, query, { schema });
const getAll = <T>(schema: z.ZodType<T>, path: string, query?: Query) => apiGetAll<T>(path, query, z.array(schema));

const id = (value: string) => encodeURIComponent(value);

// ---- Places (docs §7)

export const listPlaces = cache((type: PlaceType) => getAll(placeListItem, "/places", { type }));

/** Direct children of a place (a seat's local bodies, a Lok Sabha seat's assembly seats). */
export const listChildPlaces = cache((parentId: string) => getAll(placeListItem, "/places", { parent: parentId }));

/** v1.2 `within`: every place of `type` anywhere inside a place (not just the level below). */
export const listPlacesWithin = cache((placeId: string, type: PlaceType) =>
  getAll(placeListItem, "/places", { within: placeId, type }),
);
export const getPlace = cache((placeId: string) => getOrNull(placeDetail, `/places/${placeId}`));

/**
 * The people in office for a place. With `electionType` and `tenure`, everyone whose term overlaps the tenure,
 * past terms included (rows carry `term` and `is_current`). Plain arguments, so React `cache` dedupes the call.
 */
export const getRepresentatives = cache((placeId: string, level?: Level, electionType?: PeopleElectionFilter, tenure?: string) =>
  get(z.array(representative), `/places/${placeId}/representatives`, { level, election_type: electionType, tenure }),
);

export const getWards = cache((localBodyId: string) => get(z.array(wardRow), `/places/${localBodyId}/wards`));

export const getComposition = cache((localBodyId: string) => getOrNull(composition, `/places/${localBodyId}/composition`));

// ---- Elections (docs §15)

/** Every contest with its totals, newest election first; no candidates. */
export const listContests = cache(() => get(z.array(contestListItem), "/contests"));
export const getContest = cache((contestId: string) => getOrNull(contestDetail, `/contests/${id(contestId)}`));

// ---- People (docs §8)

/**
 * Everyone currently in office at one level, in every place (or inside `place`); with `electionType` and `tenure`,
 * every term overlapping it.
 */
export const listPeople = cache((level: Level, electionType?: PeopleElectionFilter, tenure?: string, place?: string) =>
  getAll(personListItem, "/people", { level, election_type: electionType, tenure, place }),
);

/** One page of the directory: `place` and `party` are API IDs; `year` also lists past holders. */
export const getPeoplePage = cache((place: string | undefined, party: string | undefined, year: string | undefined, limit: number, offset: number) =>
  getEnvelope(z.array(personListItem), "/people", { place, party, year, limit, offset }),
);

/**
 * The slugs among these people's that two or more people have (the API repeats a few common ward member names:
 * "sindhu"). Their person links use the API ID instead, so one slug never opens someone else's page. The row says so
 * itself (`slug_is_shared`, #228); one cached lookup for each slug whose row does not (#46).
 */
export async function sharedPersonSlugs(
  people: Iterable<{ slug?: string | null; slug_is_shared?: boolean } | null | undefined>,
): Promise<ReadonlySet<string>> {
  const said = new Map<string, boolean | undefined>();
  for (const person of people) if (person?.slug) said.set(person.slug, person.slug_is_shared ?? said.get(person.slug));
  const slugs = [...said.keys()];
  const shared = await Promise.all(slugs.map((slug) => said.get(slug) ?? isSharedSlug(slug).catch(() => false)));
  return new Set(slugs.filter((_, i) => shared[i]));
}

export const getPerson = cache((personId: string) => getOrNull(personDetail, `/people/${id(personId)}`));

/** The seat levels a person page is for, in the order a page picks them (a head is also a ward member: head first). */
const OFFICE_LEVELS: readonly Level[] = ["mla", "mp", "local_body_head", "ward_member"];

/** A person's current seat offices, as GET /people rows. */
function officeRows(person: PersonDetail): PersonListItem[] {
  const name = Object.fromEntries(Object.entries(person.name).map(([lang, fact]) => [lang, fact?.value]));
  return person.offices
    .filter((o) => o.is_current && OFFICE_LEVELS.includes(o.level as Level))
    .sort((a, b) => OFFICE_LEVELS.indexOf(a.level as Level) - OFFICE_LEVELS.indexOf(b.level as Level))
    .map((o) => ({ ...o, person: { id: person.id, name, slug: person.slug, photo: person.photo ?? null } }));
}

/**
 * The current seat offices of everyone with this slug or API ID: GET /people/{key}, not the whole directory (#46).
 * A slug several records share answers 409 shared_slug; each record behind it is read, as a duplicate record that
 * holds no office ("Anwar Sadath") must not hide the one that does.
 */
export const officeHoldersByKey = cache(async (key: string): Promise<PersonListItem[]> => {
  try {
    return officeRows(await get(personDetail, `/people/${id(key)}`));
  } catch (err) {
    if (err instanceof ApiError && err.isNotFound) return [];
    if (!(err instanceof ApiError && err.code === "shared_slug")) throw err;
    const ids = ((err.details as { people?: { id: string }[] } | undefined)?.people ?? []).map((p) => p.id);
    const people = await Promise.all(ids.map((personId) => getPerson(personId)));
    return people.flatMap((person) => (person ? officeRows(person) : []));
  }
});

/** True when two or more people in office have this slug: their links and pages then use the API ID. */
export async function isSharedSlug(slug: string): Promise<boolean> {
  return new Set((await officeHoldersByKey(slug)).map((row) => row.person.id)).size > 1;
}

// ---- Works, funds, loans, overview (docs §11, §12, §16)

/** Every work in a place (all pages). `total` and `sanctionedPaise` come from the first page's meta. */
export const listWorks = cache(async (placeId: string) => {
  // Same URL as apiGetAll's first page, so Next's fetch cache answers it once.
  const [first, works] = await Promise.all([
    getEnvelope(z.array(work), "/works", { place: placeId, limit: 100, offset: 0 }),
    getAll(work, "/works", { place: placeId }),
  ]);
  const totals = first.meta.totals as { sanctioned_paise?: number | null } | undefined;
  return { works, total: first.meta.total ?? works.length, sanctionedPaise: totals?.sanctioned_paise ?? null };
});

/** Every work on record (all pages), for the sitemap: no page reads this many. */
export const listAllWorks = cache(() => getAll(work, "/works"));

/** Every work a person proposed (all pages), with or without a place on record (#192). */
export const listProposedWorks = cache((personId: string) => getAll(work, "/works", { proposed_by: personId }));

/** How many works match, without reading them: `meta.total` of a one-row page. */
export const countWorks = async (filter: { proposedBy?: string; place?: string; fund?: string }) => {
  const { meta } = await getEnvelope(z.array(work), "/works", { proposed_by: filter.proposedBy, place: filter.place, fund: filter.fund, limit: 1 });
  return meta.total;
};

/** One page of works; `fy` is the first year of the financial year. `meta.totals` counts every matching work. */
export const getWorksPage = cache(
  (place: string | undefined, department: string | undefined, fy: string | undefined, status: string | undefined, limit: number, offset: number) =>
    getEnvelope(z.array(work), "/works", { place, department, fy, status, limit, offset }),
);

/** One page of the change log, newest first (docs §23). `after`: a claim ID from `links.next`. */
export const getChangesPage = cache((type: string, corrections: boolean, recordId: string, after: string) =>
  getEnvelope(z.array(changeApi), "/changes", { order: "newest", type, corrections: corrections ? "true" : undefined, id: recordId, after, limit: 20 }),
);

/** One page of what was done to the facts, newest first. `after`: a contribution ID from `links.next`. */
export const getContributionsPage = cache((action: string, after: string) =>
  getEnvelope(z.array(contributionApi), "/contributions", { order: "newest", action, after, limit: 20 }),
);

export const listDepartments = cache(() => get(z.array(workDepartment), "/works/departments"));

/**
 * GET /promises: a seat's promises (`place`: those applying to it or a place inside it) and/or one manifesto's
 * (`manifesto`), all terms. v1.2 rows name their manifesto and issuer, not a person.
 */
export const listPromises = cache((place: string | undefined, manifesto?: string) =>
  getAll(promiseApi, "/promises", { place, manifesto }),
);

/** Every promise of one manifesto on one topic. */
export const listTopicPromises = cache((manifesto: string, topic: string) => getAll(promiseApi, "/promises", { manifesto, topic }));

/**
 * One page of a manifesto's promises, optionally on one topic or naming one place (or a place inside it).
 * `meta.status_counts` counts every status of those, before the `status` filter.
 */
export const getPromisePage = cache(
  (manifesto: string, status: string | undefined, limit: number, offset: number, topic?: string, place?: string) =>
    getEnvelope(z.array(promiseApi), "/promises", { manifesto, topic, place, status, limit, offset }),
);

/** One work (project), with the v1.2 detail fields. null = 404. */
export const getWork = cache((workId: string) => getOrNull(workDetail, `/works/${id(workId)}`));

/** Residents' scores of a work (§18): public opinion, never part of the work's own answer. null = 404.
 * Re-read after 10 s, the API's own max-age for ratings, so a new average shows soon. */
export const getWorkRating = cache((workId: string) =>
  apiGetOrNull<WorkRating>(`/works/${id(workId)}/rating`, undefined, { revalidate: 10 }),
);

/** One promise. null = 404. */
export const getPromise = cache((promiseId: string) => getOrNull(promiseRecordApi, `/promises/${id(promiseId)}`));

// ---- v1.2 records (docs "Dev API release v1.2" §4-6)

/** GET /affidavits?person=: the declarations a person filed, newest filing first. */
export const listAffidavits = cache((personId: string) => get(z.array(declarationSummary), "/affidavits", { person: personId }));

/** GET /affidavits/{id}: one full declaration. The ID holds "#" and "@", so it is encoded (§2.3). null = 404. */
export const getAffidavit = cache((affidavitId: string) => getOrNull(declaration, `/affidavits/${id(affidavitId)}`));

/** GET /manifestos: published manifestos, issuers alphabetical, newest election first. */
export const listManifestos = cache((issuer: string | undefined, place?: string) =>
  getAll(manifestoApi, "/manifestos", { issuer, place }),
);

/** One manifesto with its topic counts. null = 404. */
export const getManifesto = cache((manifestoId: string) => getOrNull(manifestoDetailApi, `/manifestos/${id(manifestoId)}`));

/**
 * GET /observations: site checks of one work (`work`), or site checks and ward sabha visits in a place (`place`).
 * Shown beside the official record, never instead of it.
 */
export const listObservations = cache((by: "work" | "place", targetId: string, kind?: Observation["kind"]) =>
  getAll(observation, "/observations", { [by]: targetId, kind }),
);

// ---- Parties and fronts (docs §14): alphabetical, never ranked

/** `place`: seats are counted inside that place only (every party is still listed). */
export const listParties = cache((place?: string) => get(z.array(partyListItem), "/parties", { place }));
export const getParty = cache((partyId: string) => getOrNull(partyDetail, `/parties/${id(partyId)}`));

export const getFunds = cache((placeId: string) => get(funds, "/funds", { place: placeId }));

export const getLoans = cache((placeId: string) => get(loans, "/loans", { place: placeId }));

export const getOverview = cache((placeId: string) => get(overview, "/overview", { place: placeId }));

/** The election years on record, for the year filters. */
export const listElections = cache(() => get(z.array(z.object({ id: z.string(), year: z.number() })), "/elections"));

// ---- Search and source records (docs §13, §14)

/**
 * Search needs at least 2 characters (the API answers 400 otherwise). Limit 1–100, shared between the kinds;
 * `meta.counts` has every match of each kind.
 */
export const search = cache((q: string, limit = 50) => getEnvelope(z.array(searchHit), "/search", { q, limit }));

/** A source record and how many records cite it (`used_by` is paged; `citedBy` is its meta.total). null = 404. */
export const getSourceRecord = cache(async (hash12: string) => {
  try {
    const page = await getEnvelope(sourceRecordApi, `/records/${id(hash12)}`);
    return { record: page.data, citedBy: page.meta.total ?? page.data.used_by.length };
  } catch (err) {
    if (err instanceof ApiError && err.isNotFound) return null;
    throw err;
  }
});

// ---- PIN codes (docs §39)

/** `pin_search` is false until the wards of the PIN codes are loaded; GET /map/pins answers 404 until then. */
export const getMapConfig = cache(() => get(z.object({ pin_search: z.boolean() }), "/map/config"));

/** The wards a 6-digit PIN code reaches: often several, as a post office serves more than one. */
export const getPinWards = cache((pin: string) => get(pinWards, `/map/pins/${id(pin)}`));

// ---- Site URLs → API records

/** The Lok Sabha seats, assembly seats and local bodies (fewer than 50 in the pilot): the API's place references have no slug, which a link needs. */
export const placeIndex = cache(async () => {
  const [lokSabha, assembly, localBodies] = await Promise.all([
    listPlaces("lok_sabha_constituency"),
    listPlaces("assembly_constituency"),
    listPlaces("local_body"),
  ]);
  const byId = new Map([...lokSabha, ...assembly, ...localBodies].map((p) => [p.id, p]));
  return { lokSabha, assembly, localBodies, byId };
});

/** The places with this slug: a Lok Sabha seat and an assembly seat can share one. */
const listPlacesBySlug = cache((slug: string) => get(z.array(placeListItem), "/places", { slug }));

/** The place behind /place/[slug], or null when no place has that slug. */
export const findPlaceBySlug = cache(
  async (slug: string): Promise<PlaceListItem | null> => placeForSlug(slug, await listPlacesBySlug(apiPlaceSlug(slug))) ?? null,
);

/** The ward behind /ward/[slug] ("<local body slug>-<year>-ward-<number>"; without the year, the newest), or null. */
export const findWardBySlug = cache(async (slug: string) => {
  const parsed = parseWardSlug(slug);
  if (!parsed) return null;
  const localBody = (await listPlacesBySlug(parsed.localBodySlug)).find((p) => p.type === "local_body");
  if (!localBody) return null;
  const ward = findWard(await getWards(localBody.id), parsed);
  return ward ? { localBody, ward } : null;
});
