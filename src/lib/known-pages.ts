import { ApiError, apiGet, apiGetOrNull } from "@/lib/api/client";
import { LOK_SABHA_SUFFIX, parseWardSlug } from "@/lib/api/slugs";
import type { Level, PartyListItem, PersonDetail, PlaceListItem, WardRow } from "@/lib/api/types";
import { routes } from "@/lib/routes";

/**
 * For the middleware: does a person, place, ward, party, promise or source page have a record behind its address? The pages
 * can only say "not found" after [lang]/loading.tsx has streamed a 200, so the middleware asks first and answers 404
 * itself. Each answer is true, false, or null when the API could not be read in time (the page then decides).
 *
 * Every check asks the API about one record and waits for it (#46). The old checks downloaded whole lists (every
 * person, every place) in the background without waiting: on Cloudflare Workers that work is cancelled when the
 * response goes out, so it restarted on every request, burned the Worker's CPU (error 1102), and never answered.
 */

/** How long an answer is trusted. */
const TTL_MS = 5 * 60_000;
/** Longest the middleware waits for the API before letting the page decide. */
const WAIT_MS = 2000;
/** Answers kept per isolate, so random addresses cannot grow the map forever. */
const CAP = 2000;

const answers = new Map<string, { at: number; value: unknown }>();

/**
 * `ask`'s answer for `key`, kept TTL_MS. A 404 from the API is false; a slow API (over WAIT_MS) or any other error is
 * null and is not kept, so the next request asks again.
 */
async function remembered<T>(key: string, ask: () => Promise<T>): Promise<T | false | null> {
  const kept = answers.get(key);
  if (kept && Date.now() - kept.at <= TTL_MS) return kept.value as T;
  const asked = ask().catch((err) => (err instanceof ApiError && err.isNotFound ? false : null));
  const value = await Promise.race([asked, new Promise<null>((done) => setTimeout(() => done(null), WAIT_MS))]);
  if (value !== null) {
    if (answers.size >= CAP) answers.delete(answers.keys().next().value!);
    answers.set(key, { at: Date.now(), value });
  }
  return value;
}

const PERSON_LEVELS: string[] = ["mp", "mla", "local_body_head", "ward_member"] satisfies Level[];

/**
 * /mla/[key], /mp/[key], … : GET /people/{slug or ID}. A person page is for someone in one of those offices now. A
 * slug two people share (409 shared_slug) is known: the page answers "Which person?" (#42).
 */
export function isKnownPerson(key: string): Promise<boolean | null> {
  return remembered(`person:${key}`, async () => {
    try {
      return inOffice(await apiGet<PersonDetail>(`/people/${encodeURIComponent(key)}`));
    } catch (err) {
      if (err instanceof ApiError && err.code === "shared_slug") return true;
      throw err;
    }
  });
}

const inOffice = (person: PersonDetail) => person.offices.some((o) => o.is_current && PERSON_LEVELS.includes(o.level));

/**
 * Where /candidate/[slug]/declaration leads (#61): the declaration at the person's ID. A slug several records share is
 * the one person in office, as at /mla/[slug]; with several in office, "Which person?" (any office's address shows
 * it); with none, the search for that name. Throws ApiError: 404 when nobody has the slug, else the API failed.
 */
export async function findDeclaration(slug: string): Promise<string> {
  try {
    return routes.personDeclaration((await apiGet<PersonDetail>(`/people/${encodeURIComponent(slug)}`)).id);
  } catch (err) {
    if (!(err instanceof ApiError && err.code === "shared_slug")) throw err;
    const { people = [] } = (err.details ?? {}) as { people?: { id: string }[] };
    const records = await Promise.all(people.map(({ id }) => apiGetOrNull<PersonDetail>(`/people/${encodeURIComponent(id)}`)));
    const holders = records.filter((person) => person !== null).filter(inOffice);
    if (holders.length === 1) return routes.personDeclaration(holders[0].id);
    if (holders.length > 1) return routes.office("member", slug);
    return `${routes.search}?${new URLSearchParams({ q: slug.replaceAll("-", " ") })}`;
  }
}

/** findDeclaration for the middleware: its address, false when nobody has the slug, null when the API could not be read. */
export function declarationAddress(slug: string): Promise<string | false | null> {
  return remembered(`declaration:${slug}`, () => findDeclaration(slug));
}

/** The place a /place/[slug] or ward address names, as services findPlaceBySlug reads it: GET /places?slug=. */
async function findPlace(slug: string): Promise<PlaceListItem | undefined> {
  const lokSabha = slug.endsWith(LOK_SABHA_SUFFIX);
  const places = await apiGet<PlaceListItem[]>("/places", { slug: lokSabha ? slug.slice(0, -LOK_SABHA_SUFFIX.length) : slug });
  return lokSabha
    ? places.find((p) => p.type === "lok_sabha_constituency")
    : (places.find((p) => p.type === "assembly_constituency") ?? places.find((p) => p.type === "local_body"));
}

export function isKnownPlace(slug: string): Promise<boolean | null> {
  return remembered(`place:${slug}`, async () => (await findPlace(slug)) !== undefined);
}

/** /ward/[slug]: "<local body slug>-ward-<number>", where the local body has a ward with that number. */
export async function isKnownWard(slug: string): Promise<boolean | null> {
  const parsed = parseWardSlug(slug);
  if (!parsed) return false;
  return remembered(`ward:${slug}`, async () => {
    const places = await apiGet<PlaceListItem[]>("/places", { slug: parsed.localBodySlug });
    const localBody = places.find((p) => p.type === "local_body");
    if (!localBody) return false;
    const wards = await apiGet<WardRow[]>(`/places/${localBody.id}/wards`);
    return wards.some((w) => w.number === parsed.number);
  });
}

/** /party/[slug]: GET /parties (about 30 rows, not paged) has every party's and front's slug. */
export function isKnownParty(slug: string): Promise<boolean | null> {
  return remembered(`party:${slug}`, async () => (await apiGet<PartyListItem[]>("/parties")).some((p) => p.slug === slug));
}

/** /promise/[id]: GET /promises/{id} answers 404 for an unknown promise. */
export function isKnownPromise(id: string): Promise<boolean | null> {
  return remembered(`promise:${id}`, async () => (await apiGet(`/promises/${encodeURIComponent(id)}`), true));
}

/** /source/[hash12]: GET /records/{hash12} answers 404 for an unknown or hidden source. */
export function isKnownSource(hash12: string): Promise<boolean | null> {
  const key = hash12.toLowerCase();
  return remembered(`source:${key}`, async () => (await apiGet(`/records/${key}`), true));
}
