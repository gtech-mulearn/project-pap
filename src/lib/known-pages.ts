import { apiGet, apiGetAll } from "@/lib/api/client";
import { LOK_SABHA_SUFFIX, parseWardSlug } from "@/lib/api/slugs";
import type { Level, PersonListItem, PlaceListItem, WardRow } from "@/lib/api/types";

/**
 * For the middleware: does a person, place or ward page have a record behind its address? The pages can only say
 * "not found" after [lang]/loading.tsx has streamed a 200, so the middleware asks first and answers 404 itself.
 * Each answer is true, false, or null when the API lists could not be read (the page then decides, as before).
 */

/** How long the middleware trusts its copy of an API list. */
const TTL_MS = 5 * 60_000;

/** A list loaded at most once per TTL_MS; a failed load is not kept, so the next request tries again. */
function cachedList<T>(load: () => Promise<T>) {
  let entry: { at: number; value: Promise<T> } | null = null;
  return async (): Promise<T | null> => {
    if (!entry || Date.now() - entry.at > TTL_MS) entry = { at: Date.now(), value: load() };
    try {
      return await entry.value;
    } catch {
      entry = null;
      return null;
    }
  };
}

const PERSON_LEVELS: Level[] = ["mp", "mla", "local_body_head", "ward_member"];

/**
 * Every key a person page answers to: each person's API ID, and their slug unless two people share it (a shared
 * slug's page is a 404; its people are linked by API ID, as in services sharedPersonSlugs).
 */
const personKeys = cachedList(async () => {
  const owner = new Map<string, string>();
  const shared = new Set<string>();
  const keys = new Set<string>();
  for (const rows of await Promise.all(PERSON_LEVELS.map((level) => apiGetAll<PersonListItem>("/people", { level })))) {
    for (const { person } of rows) {
      keys.add(person.id);
      if (!person.slug) continue;
      const id = owner.get(person.slug);
      if (id === undefined) owner.set(person.slug, person.id);
      else if (id !== person.id) shared.add(person.slug);
    }
  }
  for (const slug of owner.keys()) if (!shared.has(slug)) keys.add(slug);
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
