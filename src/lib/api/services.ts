import { cache } from "react";
import { ApiError, apiGet, apiGetAll, apiGetEnvelope, apiGetOrNull } from "./client";
import { LOK_SABHA_SUFFIX, parseWardSlug } from "./slugs";
import type {
  Composition,
  Funds,
  Level,
  Loans,
  Overview,
  PersonDetail,
  PeopleElectionFilter,
  PersonListItem,
  PlaceDetail,
  PlaceListItem,
  PlaceType,
  PromiseApi,
  PromiseRecordApi,
  Representative,
  SearchHit,
  SourceRecordApi,
  WardRow,
  Work,
} from "./types";

/**
 * One function per endpoint of the PAP API v1 that the site uses. Each is wrapped in React `cache`, so a page and its
 * generateMetadata share one request. IDs are passed exactly as the API returned them: place IDs go into the path as
 * they are (docs §4); other IDs are percent-encoded.
 * Not used, because the docs say they are not built: `?on=` history (501) and search paging (`offset`).
 */

const id = (value: string) => encodeURIComponent(value);

// ---- Places (docs §7)

export const listPlaces = cache((type: PlaceType) => apiGetAll<PlaceListItem>("/places", { type }));

/** Direct children of a place (a seat's local bodies, a Lok Sabha seat's assembly seats). */
export const listChildPlaces = cache((parentId: string) => apiGetAll<PlaceListItem>("/places", { parent: parentId }));

export const getPlace = cache((placeId: string) => apiGetOrNull<PlaceDetail>(`/places/${placeId}`));

/**
 * The people in office for a place. With `electionType` and `tenure`, everyone whose term overlaps the tenure,
 * past terms included (rows carry `term` and `is_current`). Plain arguments, so React `cache` dedupes the call.
 */
export const getRepresentatives = cache((placeId: string, level?: Level, electionType?: PeopleElectionFilter, tenure?: string) =>
  apiGet<Representative[]>(`/places/${placeId}/representatives`, { level, election_type: electionType, tenure }),
);

export const getWards = cache((localBodyId: string) => apiGet<WardRow[]>(`/places/${localBodyId}/wards`));

export const getComposition = cache((localBodyId: string) => apiGetOrNull<Composition>(`/places/${localBodyId}/composition`));

// ---- People (docs §8)

/** Everyone currently in office at one level, in every place; with `electionType` and `tenure`, every term overlapping it. */
export const listPeople = cache((level: Level, electionType?: PeopleElectionFilter, tenure?: string) =>
  apiGetAll<PersonListItem>("/people", { level, election_type: electionType, tenure }),
);

export const getPerson = cache((personId: string) => apiGetOrNull<PersonDetail>(`/people/${id(personId)}`));

// ---- Works, funds, loans, overview (docs §11, §12, §16)

/** Works in a place. `total` and `sanctionedPaise` cover every match, not only the first page. */
export const listWorks = cache(async (placeId: string) => {
  const page = await apiGetEnvelope<Work[]>("/works", { place: placeId, limit: 100 });
  const totals = page.meta.totals as { sanctioned_paise?: number | null } | undefined;
  return { works: page.data, total: page.meta.total ?? page.data.length, sanctionedPaise: totals?.sanctioned_paise ?? null };
});

/** GET /promises?place=: every promise recorded for a seat (all terms). */
export const listPromises = cache((placeId: string) => apiGetAll<PromiseApi>("/promises", { place: placeId }));

/** One work (project). null = 404. */
export const getWork = cache((workId: string) => apiGetOrNull<Work>(`/works/${id(workId)}`));

/**
 * A person's promises. The API accepts `person` but may ignore it (it filters by place only, see listPromises), so
 * only rows that name this person are kept, and the counts are taken from those rows, not from meta.
 * shortcut: one page of 100, and a row without `person` is dropped as unattributable; page through and revisit once
 * promises are loaded on the API.
 */
export const listPersonPromises = cache(async (personId: string) => {
  const page = await apiGetEnvelope<PromiseRecordApi[]>("/promises", { person: personId, limit: 100 });
  const promises = page.data.filter((row) => row.person?.id === personId);
  const statusCounts: Record<string, number> = {};
  for (const row of promises) statusCounts[row.status] = (statusCounts[row.status] ?? 0) + 1;
  return { promises, total: promises.length, statusCounts };
});

/** One promise. null = 404. */
export const getPromise = cache((promiseId: string) => apiGetOrNull<PromiseRecordApi>(`/promises/${id(promiseId)}`));

export const getFunds = cache((placeId: string) => apiGet<Funds>("/funds", { place: placeId }));

export const getLoans = cache((placeId: string) => apiGet<Loans>("/loans", { place: placeId }));

export const getOverview = cache((placeId: string) => apiGet<Overview>("/overview", { place: placeId }));

// ---- Search and source records (docs §13, §14)

/** Search needs at least 2 characters (the API answers 400 otherwise). Limit 1–100. */
export const search = cache((q: string, limit = 50) => apiGet<SearchHit[]>("/search", { q, limit }));

/** A source record and how many records cite it (`used_by` is paged; `citedBy` is its meta.total). null = 404. */
export const getSourceRecord = cache(async (hash12: string) => {
  try {
    const page = await apiGetEnvelope<SourceRecordApi>(`/records/${id(hash12)}`);
    return { record: page.data, citedBy: page.meta.total ?? page.data.used_by.length };
  } catch (err) {
    if (err instanceof ApiError && err.isNotFound) return null;
    throw err;
  }
});

// ---- Site URLs → API records

/** The Lok Sabha seats, assembly seats and local bodies (fewer than 50 in the pilot), for slug lookups. */
export const placeIndex = cache(async () => {
  const [lokSabha, assembly, localBodies] = await Promise.all([
    listPlaces("lok_sabha_constituency"),
    listPlaces("assembly_constituency"),
    listPlaces("local_body"),
  ]);
  const byId = new Map([...lokSabha, ...assembly, ...localBodies].map((p) => [p.id, p]));
  return { lokSabha, assembly, localBodies, byId };
});

/** The place behind /places/[slug], or null when no place has that slug. */
export const findPlaceBySlug = cache(async (slug: string): Promise<PlaceListItem | null> => {
  const { lokSabha, assembly, localBodies } = await placeIndex();
  if (slug.endsWith(LOK_SABHA_SUFFIX)) {
    const base = slug.slice(0, -LOK_SABHA_SUFFIX.length);
    return lokSabha.find((p) => p.slug === base) ?? null;
  }
  return assembly.find((p) => p.slug === slug) ?? localBodies.find((p) => p.slug === slug) ?? null;
});

/** The ward behind /wards/[slug] ("<local body slug>-ward-<number>"), or null. */
export const findWardBySlug = cache(async (slug: string) => {
  const parsed = parseWardSlug(slug);
  if (!parsed) return null;
  const { localBodies } = await placeIndex();
  const localBody = localBodies.find((p) => p.slug === parsed.localBodySlug);
  if (!localBody) return null;
  // Wards that share a number are ordered by ID (docs §7): the first is used.
  const ward = (await getWards(localBody.id)).find((w) => w.number === parsed.number);
  return ward ? { localBody, ward } : null;
});
