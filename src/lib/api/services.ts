import { cache } from "react";
import { ApiError, apiGet, apiGetAll, apiGetEnvelope, apiGetOrNull } from "./client";
import { LOK_SABHA_SUFFIX, parseWardSlug } from "./slugs";
import type { WorkRating } from "@/lib/reader";
import type {
  Composition,
  Declaration,
  DeclarationSummary,
  Funds,
  ManifestoApi,
  PartyDetail,
  PartyListItem,
  Observation,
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
  WorkDetail,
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

/** v1.2 `within`: every place of `type` anywhere inside a place (not just the level below). */
export const listPlacesWithin = cache((placeId: string, type: PlaceType) =>
  apiGetAll<PlaceListItem>("/places", { within: placeId, type }),
);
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

/**
 * Everyone currently in office at one level, in every place (or inside `place`); with `electionType` and `tenure`,
 * every term overlapping it.
 */
export const listPeople = cache((level: Level, electionType?: PeopleElectionFilter, tenure?: string, place?: string) =>
  apiGetAll<PersonListItem>("/people", { level, election_type: electionType, tenure, place }),
);

/**
 * Slugs that two or more people in office have (the API repeats a few common ward member names: "sindhu"). Their
 * person links use the API ID instead, so one slug never opens someone else's page.
 */
export const sharedPersonSlugs = cache(async (): Promise<ReadonlySet<string>> => {
  const levels: Level[] = ["mp", "mla", "local_body_head", "ward_member"];
  const owner = new Map<string, string>();
  const shared = new Set<string>();
  for (const rows of await Promise.all(levels.map((level) => listPeople(level)))) {
    for (const { person } of rows) {
      if (!person.slug) continue;
      const id = owner.get(person.slug);
      if (id === undefined) owner.set(person.slug, person.id);
      else if (id !== person.id) shared.add(person.slug);
    }
  }
  return shared;
});

export const getPerson = cache((personId: string) => apiGetOrNull<PersonDetail>(`/people/${id(personId)}`));

// ---- Works, funds, loans, overview (docs §11, §12, §16)

/** Every work in a place (all pages). `total` and `sanctionedPaise` come from the first page's meta. */
export const listWorks = cache(async (placeId: string) => {
  // Same URL as apiGetAll's first page, so Next's fetch cache answers it once.
  const [first, works] = await Promise.all([
    apiGetEnvelope<Work[]>("/works", { place: placeId, limit: 100, offset: 0 }),
    apiGetAll<Work>("/works", { place: placeId }),
  ]);
  const totals = first.meta.totals as { sanctioned_paise?: number | null } | undefined;
  return { works, total: first.meta.total ?? works.length, sanctionedPaise: totals?.sanctioned_paise ?? null };
});

/**
 * GET /promises: a seat's promises (`place`: those applying to it or a place inside it) and/or one manifesto's
 * (`manifesto`), all terms. v1.2 rows name their manifesto and issuer, not a person.
 */
export const listPromises = cache((place: string | undefined, manifesto?: string) =>
  apiGetAll<PromiseApi>("/promises", { place, manifesto }),
);

/** One work (project), with the v1.2 detail fields. null = 404. */
export const getWork = cache((workId: string) => apiGetOrNull<WorkDetail>(`/works/${id(workId)}`));

/** Residents' scores of a work (§18): public opinion, never part of the work's own answer. null = 404.
 * Re-read after 10 s, the API's own max-age for ratings, so a new average shows soon. */
export const getWorkRating = cache((workId: string) =>
  apiGetOrNull<WorkRating>(`/works/${id(workId)}/rating`, undefined, 10),
);

/** One promise. null = 404. */
export const getPromise = cache((promiseId: string) => apiGetOrNull<PromiseRecordApi>(`/promises/${id(promiseId)}`));

// ---- v1.2 records (docs "Dev API release v1.2" §4-6)

/** GET /affidavits?person=: the declarations a person filed, newest filing first. */
export const listAffidavits = cache((personId: string) => apiGet<DeclarationSummary[]>("/affidavits", { person: personId }));

/** GET /affidavits/{id}: one full declaration. The ID holds "#" and "@", so it is encoded (§2.3). null = 404. */
export const getAffidavit = cache((affidavitId: string) => apiGetOrNull<Declaration>(`/affidavits/${id(affidavitId)}`));

/** GET /manifestos: published manifestos, issuers alphabetical, newest election first. */
export const listManifestos = cache((issuer: string | undefined, place?: string) =>
  apiGetAll<ManifestoApi>("/manifestos", { issuer, place }),
);

/**
 * GET /observations: site checks of one work (`work`), or site checks and ward sabha visits in a place (`place`).
 * Shown beside the official record, never instead of it.
 */
export const listObservations = cache((by: "work" | "place", targetId: string, kind?: Observation["kind"]) =>
  apiGetAll<Observation>("/observations", { [by]: targetId, kind }),
);

// ---- Parties and fronts (docs §14): alphabetical, never ranked

export const listParties = cache(() => apiGet<PartyListItem[]>("/parties"));
export const getParty = cache((partyId: string) => apiGetOrNull<PartyDetail>(`/parties/${id(partyId)}`));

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
