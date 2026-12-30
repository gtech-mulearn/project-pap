import { cache } from "react";
import { ApiError, apiGet, apiGetAll, apiGetEnvelope, apiGetOrNull } from "./client";
import { findWard, LOK_SABHA_SUFFIX, parseWardSlug } from "./slugs";
import type { WorkRating } from "@/lib/reader";
import type {
  ChangeApi,
  Composition,
  ContestDetail,
  ContestListItem,
  Declaration,
  DeclarationSummary,
  Funds,
  ManifestoApi,
  ManifestoDetailApi,
  PartyDetail,
  PartyListItem,
  PinWards,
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
  WorkDepartment,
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

// ---- Elections (docs §15)

/** Every contest with its totals, newest election first; no candidates. */
export const listContests = cache(() => apiGet<ContestListItem[]>("/contests"));
export const getContest = cache((contestId: string) => apiGetOrNull<ContestDetail>(`/contests/${id(contestId)}`));

// ---- People (docs §8)

/**
 * Everyone currently in office at one level, in every place (or inside `place`); with `electionType` and `tenure`,
 * every term overlapping it.
 */
export const listPeople = cache((level: Level, electionType?: PeopleElectionFilter, tenure?: string, place?: string) =>
  apiGetAll<PersonListItem>("/people", { level, election_type: electionType, tenure, place }),
);

/** One page of the directory: `place` and `party` are API IDs; `year` also lists past holders. */
export const getPeoplePage = cache((place: string | undefined, party: string | undefined, year: string | undefined, limit: number, offset: number) =>
  apiGetEnvelope<PersonListItem[]>("/people", { place, party, year, limit, offset }),
);

/**
 * The slugs among these that two or more people in office have (the API repeats a few common ward member names:
 * "sindhu"). Their person links use the API ID instead, so one slug never opens someone else's page. One cached
 * lookup per slug, not the whole directory (#46).
 */
export async function sharedPersonSlugs(slugs: Iterable<string | null | undefined>): Promise<ReadonlySet<string>> {
  const unique = [...new Set([...slugs].filter((slug): slug is string => !!slug))];
  const shared = await Promise.all(unique.map((slug) => isSharedSlug(slug).catch(() => false)));
  return new Set(unique.filter((_, i) => shared[i]));
}

export const getPerson = cache((personId: string) => apiGetOrNull<PersonDetail>(`/people/${id(personId)}`));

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
    return officeRows(await apiGet<PersonDetail>(`/people/${id(key)}`));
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
    apiGetEnvelope<Work[]>("/works", { place: placeId, limit: 100, offset: 0 }),
    apiGetAll<Work>("/works", { place: placeId }),
  ]);
  const totals = first.meta.totals as { sanctioned_paise?: number | null } | undefined;
  return { works, total: first.meta.total ?? works.length, sanctionedPaise: totals?.sanctioned_paise ?? null };
});

/** Every work a person proposed (all pages), with or without a place on record (#192). */
export const listProposedWorks = cache((personId: string) => apiGetAll<Work>("/works", { proposed_by: personId }));

/** One page of works; `fy` is the first year of the financial year. `meta.totals` counts every matching work. */
export const getWorksPage = cache(
  (place: string | undefined, department: string | undefined, fy: string | undefined, status: string | undefined, limit: number, offset: number) =>
    apiGetEnvelope<Work[]>("/works", { place, department, fy, status, limit, offset }),
);

/** One page of the change log, newest first (docs §23). `after`: a claim ID from `links.next`. */
export const getChangesPage = cache((type: string, corrections: boolean, recordId: string, after: string) =>
  apiGetEnvelope<ChangeApi[]>("/changes", { order: "newest", type, corrections: corrections ? "true" : undefined, id: recordId, after, limit: 20 }),
);

export const listDepartments = cache(() => apiGet<WorkDepartment[]>("/works/departments"));

/**
 * GET /promises: a seat's promises (`place`: those applying to it or a place inside it) and/or one manifesto's
 * (`manifesto`), all terms. v1.2 rows name their manifesto and issuer, not a person.
 */
export const listPromises = cache((place: string | undefined, manifesto?: string) =>
  apiGetAll<PromiseApi>("/promises", { place, manifesto }),
);

/** Every promise of one manifesto on one topic. */
export const listTopicPromises = cache((manifesto: string, topic: string) => apiGetAll<PromiseApi>("/promises", { manifesto, topic }));

/**
 * One page of a manifesto's promises, optionally on one topic or naming one place (or a place inside it).
 * `meta.status_counts` counts every status of those, before the `status` filter.
 */
export const getPromisePage = cache(
  (manifesto: string, status: string | undefined, limit: number, offset: number, topic?: string, place?: string) =>
    apiGetEnvelope<PromiseApi[]>("/promises", { manifesto, topic, place, status, limit, offset }),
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

/** One manifesto with its topic counts. null = 404. */
export const getManifesto = cache((manifestoId: string) => apiGetOrNull<ManifestoDetailApi>(`/manifestos/${id(manifestoId)}`));

/**
 * GET /observations: site checks of one work (`work`), or site checks and ward sabha visits in a place (`place`).
 * Shown beside the official record, never instead of it.
 */
export const listObservations = cache((by: "work" | "place", targetId: string, kind?: Observation["kind"]) =>
  apiGetAll<Observation>("/observations", { [by]: targetId, kind }),
);

// ---- Parties and fronts (docs §14): alphabetical, never ranked

/** `place`: seats are counted inside that place only (every party is still listed). */
export const listParties = cache((place?: string) => apiGet<PartyListItem[]>("/parties", { place }));
export const getParty = cache((partyId: string) => apiGetOrNull<PartyDetail>(`/parties/${id(partyId)}`));

export const getFunds = cache((placeId: string) => apiGet<Funds>("/funds", { place: placeId }));

export const getLoans = cache((placeId: string) => apiGet<Loans>("/loans", { place: placeId }));

export const getOverview = cache((placeId: string) => apiGet<Overview>("/overview", { place: placeId }));

/** The election years on record, for the year filters. */
export const listElections = cache(() => apiGet<{ id: string; year: number }[]>("/elections"));

// ---- Search and source records (docs §13, §14)

/**
 * Search needs at least 2 characters (the API answers 400 otherwise). Limit 1–100, shared between the kinds;
 * `meta.counts` has every match of each kind.
 */
export const search = cache((q: string, limit = 50) => apiGetEnvelope<SearchHit[]>("/search", { q, limit }));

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

// ---- PIN codes (docs §39)

/** `pin_search` is false until the wards of the PIN codes are loaded; GET /map/pins answers 404 until then. */
export const getMapConfig = cache(() => apiGet<{ pin_search: boolean }>("/map/config"));

/** The wards a 6-digit PIN code reaches: often several, as a post office serves more than one. */
export const getPinWards = cache((pin: string) => apiGet<PinWards>(`/map/pins/${id(pin)}`));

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

/** The place behind /place/[slug], or null when no place has that slug. */
export const findPlaceBySlug = cache(async (slug: string): Promise<PlaceListItem | null> => {
  const { lokSabha, assembly, localBodies } = await placeIndex();
  if (slug.endsWith(LOK_SABHA_SUFFIX)) {
    const base = slug.slice(0, -LOK_SABHA_SUFFIX.length);
    return lokSabha.find((p) => p.slug === base) ?? null;
  }
  return assembly.find((p) => p.slug === slug) ?? localBodies.find((p) => p.slug === slug) ?? null;
});

/** The ward behind /ward/[slug] ("<local body slug>-<year>-ward-<number>"; without the year, the newest), or null. */
export const findWardBySlug = cache(async (slug: string) => {
  const parsed = parseWardSlug(slug);
  if (!parsed) return null;
  const { localBodies } = await placeIndex();
  const localBody = localBodies.find((p) => p.slug === parsed.localBodySlug);
  if (!localBody) return null;
  const ward = findWard(await getWards(localBody.id), parsed);
  return ward ? { localBody, ward } : null;
});
