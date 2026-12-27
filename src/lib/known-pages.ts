import { ApiError, apiGet, apiGetAll } from "@/lib/api/client";
import { LOK_SABHA_SUFFIX, parseWardSlug } from "@/lib/api/slugs";
import type { Level, PartyListItem, PersonListItem, PlaceListItem, WardRow } from "@/lib/api/types";

/**
 * For the middleware: does a person, place or ward page have a record behind its address? The pages can only say
 * "not found" after [lang]/loading.tsx has streamed a 200, so the middleware asks first and answers 404 itself.
 * Each answer is true, false, or null when the API lists could not be read (the page then decides, as before).
 */

/** How long the middleware trusts its copy of an API list. */
const TTL_MS = 5 * 60_000;

/**
 * A list refreshed in the background at most once per TTL_MS. The middleware never waits for it: waiting held every
 * cold page for the whole list (11 slow requests for the people) before the page fetched the same data again. Until
 * the first load lands it answers null (the page decides); after that, the last good copy while a refresh runs. A
 * failed load keeps the old copy, and the next request tries again.
 */
function cachedList<T>(load: () => Promise<T>) {
  let entry: { at: number; value: T } | null = null;
  let loading: Promise<void> | null = null;
  return async (): Promise<T | null> => {
    if (!loading && (!entry || Date.now() - entry.at > TTL_MS)) {
      loading = load()
        .then((value) => void (entry = { at: Date.now(), value }))
        .catch(() => {})
        .finally(() => (loading = null));
    }
    return entry?.value ?? null;
  };
}

const PERSON_LEVELS: Level[] = ["mp", "mla", "local_body_head", "ward_member"];

/**
 * Every key a person page answers to: each person's API ID and every slug. A slug two people share answers "Which
 * person?" (#42), linking each of them by API ID, as in services sharedPersonSlugs.
 */
const personKeys = cachedList(async () => {
  const keys = new Set<string>();
  for (const rows of await Promise.all(PERSON_LEVELS.map((level) => apiGetAll<PersonListItem>("/people", { level })))) {
    for (const { person } of rows) {
      keys.add(person.id);
      if (person.slug) keys.add(person.slug);
    }
  }
  return keys;
});

/** /place/[slug] slugs (as services findPlaceBySlug reads them), and each local body's ID by slug for the wards. */
const placeSlugs = cachedList(async () => {
  const [lokSabha, assembly, localBodies] = await Promise.all(
    (["lok_sabha_constituency", "assembly_constituency", "local_body"] as const).map((type) =>
      apiGetAll<PlaceListItem>("/places", { type }),
    ),
  );
  const slugs = new Set([...lokSabha.map((p) => `${p.slug}${LOK_SABHA_SUFFIX}`), ...assembly.map((p) => p.slug), ...localBodies.map((p) => p.slug)]);
  return { slugs, localBodyIds: new Map(localBodies.map((p) => [p.slug, p.id])) };
});

/** Ward numbers per local body ID, each list cached on its own. */
const wardLists = new Map<string, () => Promise<ReadonlySet<number> | null>>();

export async function isKnownPerson(key: string): Promise<boolean | null> {
  const keys = await personKeys();
  return keys && keys.has(key);
}

/** Source answers by hash, each kept TTL_MS; at most SOURCE_CAP kept, so random addresses cannot grow it forever. */
const sourceAnswers = new Map<string, { at: number; value: boolean }>();
const SOURCE_CAP = 2000;
const SOURCE_WAIT_MS = 2000;

/**
 * /source/[hash12]: GET /records/{hash12} answers 404 for an unknown or hidden source. There is no list of sources to
 * load in the background, so this one asks per source and waits at most SOURCE_WAIT_MS; slower, or any other error,
 * answers null (the page decides, as before).
 */
export async function isKnownSource(hash12: string): Promise<boolean | null> {
  const key = hash12.toLowerCase();
  const kept = sourceAnswers.get(key);
  if (kept && Date.now() - kept.at <= TTL_MS) return kept.value;
  const ask = apiGet(`/records/${key}`).then(
    () => true,
    (err) => (err instanceof ApiError && err.isNotFound ? false : null),
  );
  const value = await Promise.race([ask, new Promise<null>((done) => setTimeout(() => done(null), SOURCE_WAIT_MS))]);
  if (value !== null) {
    if (sourceAnswers.size >= SOURCE_CAP) sourceAnswers.delete(sourceAnswers.keys().next().value!);
    sourceAnswers.set(key, { at: Date.now(), value });
  }
  return value;
}

/** /party/[slug]: every party's and front's slug (GET /parties, not paged). */
const partySlugs = cachedList(async () => new Set((await apiGet<PartyListItem[]>("/parties")).map((p) => p.slug)));

export async function isKnownParty(slug: string): Promise<boolean | null> {
  const slugs = await partySlugs();
  return slugs && slugs.has(slug);
}

export async function isKnownPlace(slug: string): Promise<boolean | null> {
  const places = await placeSlugs();
  return places && places.slugs.has(slug);
}

/** /ward/[slug]: "<local body slug>-ward-<number>", where the local body has a ward with that number. */
export async function isKnownWard(slug: string): Promise<boolean | null> {
  const parsed = parseWardSlug(slug);
  if (!parsed) return false;
  const places = await placeSlugs();
  if (!places) return null;
  const localBodyId = places.localBodyIds.get(parsed.localBodySlug);
  if (!localBodyId) return false;
  let wards = wardLists.get(localBodyId);
  if (!wards) {
    wards = cachedList(async () => new Set((await apiGet<WardRow[]>(`/places/${localBodyId}/wards`)).map((w) => w.number)));
    wardLists.set(localBodyId, wards);
  }
  const numbers = await wards();
  return numbers && numbers.has(parsed.number);
}
