import { ApiError, apiGet, apiGetOrNull } from "@/lib/api/client";
import { findWard, isApiPersonId, LOK_SABHA_SUFFIX, parseWardSlug, wardSlug } from "@/lib/api/slugs";
import type { Level, PartyListItem, PersonDetail, PlaceListItem, PromiseRecordApi, WardRow } from "@/lib/api/types";
import { officeOf } from "@/lib/person/office";
import { routes, type Office, type PersonTabPath } from "@/lib/routes";

/**
 * For the middleware: does a person, place, ward, party, promise, project or source page have a record behind its address? The pages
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

/** In the order a person page picks its office (services OFFICE_LEVELS). */
const PERSON_LEVELS: string[] = ["mla", "mp", "local_body_head", "ward_member"] satisfies Level[];

const getPerson = (key: string) => apiGet<PersonDetail>(`/people/${encodeURIComponent(key)}`);

/**
 * /mla/[key], /mp/[key], … and their tabs: GET /people/{slug or ID}. A person page is for someone in one of those
 * offices now, a tab only for an MLA or MP. A slug two people share (409 shared_slug) is known: the page answers
 * "Which person?" (#42). For one person, the answer is the office their page is under, so the middleware can move a
 * wrong one (/mla/hibi-eden, #54).
 */
export function isKnownPerson(key: string, tab = ""): Promise<Office | boolean | null> {
  return remembered<Office | boolean>(`person:${key}/${tab}`, async () => {
    try {
      const person = await getPerson(key);
      return (tab ? hasTab(person, tab) : inOffice(person)) && (pageOffice(person) ?? true);
    } catch (err) {
      if (err instanceof ApiError && err.code === "shared_slug") return true;
      throw err;
    }
  });
}

const holds = (person: PersonDetail, levels: string[]) => person.offices.some((o) => o.is_current && levels.includes(o.level));
const inOffice = (person: PersonDetail) => holds(person, PERSON_LEVELS);
/** Only an MLA's page has the Questions tab; an MP's has the others. */
const hasTab = (person: PersonDetail, tab: string) => holds(person, tab === "questions" ? ["mla"] : ["mla", "mp"]);
function pageOffice({ offices }: PersonDetail): Office | null {
  const [first] = PERSON_LEVELS.flatMap((level) => offices.filter((o) => o.is_current && o.level === level));
  return first ? officeOf(first) : null;
}

/**
 * The person a /candidate/[slug] address names. A slug several records share is the one person in office, as at
 * /mla/[slug]; else an address instead: with several in office, "Which person?" (any office's address shows it); with
 * none, the search for that name. Throws ApiError: 404 when nobody has the slug, else the API failed.
 */
async function personBySlug(slug: string): Promise<PersonDetail | string> {
  try {
    return await getPerson(slug);
  } catch (err) {
    if (!(err instanceof ApiError && err.code === "shared_slug")) throw err;
    const { people = [] } = (err.details ?? {}) as { people?: { id: string }[] };
    const records = await Promise.all(people.map(({ id }) => apiGetOrNull<PersonDetail>(`/people/${encodeURIComponent(id)}`)));
    const holders = records.filter((person) => person !== null).filter(inOffice);
    if (holders.length === 1) return holders[0];
    if (holders.length > 1) return routes.office("member", slug);
    return `${routes.search}?${new URLSearchParams({ q: slug.replaceAll("-", " ") })}`;
  }
}

/** Where /candidate/[slug]/declaration leads (#61): the declaration at the person's ID, or personBySlug's address. */
export async function findDeclaration(slug: string): Promise<string> {
  const person = await personBySlug(slug);
  return typeof person === "string" ? person : routes.personDeclaration(person.id);
}

/**
 * Where /candidate/[slug]/[tab] leads, for the middleware: their /mla, /mp, … page (#54); an address by ID for someone
 * out of office, as the slug alone opens no page for them (#64); false when there is no such page; null when the API
 * could not be read.
 */
export function candidateAddress(slug: string, tab: string): Promise<string | false | null> {
  return remembered<string | false>(`candidate-slug:${slug}/${tab}`, async () => {
    if (tab === "declaration") return findDeclaration(slug);
    const person = await personBySlug(slug);
    if (typeof person === "string") return person;
    const office = pageOffice(person);
    if (office && (!tab || hasTab(person, tab))) return routes.office(office, slug, (tab && `/${tab}`) as PersonTabPath);
    if (tab === "manifesto") return routes.manifesto(person.id);
    return tab === "" && routes.person(person.id);
  });
}

/** /candidate/[ID]/[tab]: anyone on record has the page, a manifesto and a declaration; the other tabs move to /mla or /mp. */
export function isKnownCandidate(id: string, tab: string): Promise<boolean | null> {
  return remembered(`candidate:${id}/${tab}`, async () => {
    const person = await getPerson(id);
    return ["", "manifesto", "declaration"].includes(tab) || hasTab(person, tab);
  });
}

/** /candidate/[ID]/manifesto/[promise]: both exist, and the promise is in a manifesto the person stood on. */
export async function isKnownPersonPromise(id: string, promiseId: string): Promise<boolean | null> {
  if (!isApiPersonId(id)) return false;
  return remembered(`candidate:${id}/manifesto/${promiseId}`, async () => {
    const [person, promise] = await Promise.all([getPerson(id), apiGet<PromiseRecordApi>(`/promises/${encodeURIComponent(promiseId)}`)]);
    // An older answer without `manifestos`: the page works it out (theirManifestos).
    return person.manifestos?.some((m) => m.id === promise.manifesto_id) ?? true;
  });
}

/** /projects/[ID]: GET /works/{id} answers 404 for an unknown work. */
export function isKnownWork(id: string): Promise<boolean | null> {
  return remembered(`work:${id}`, async () => (await apiGet(`/works/${encodeURIComponent(id)}`), true));
}

/** /results/[ID]: GET /contests/{id} answers 404 for an unknown contest. */
export function isKnownContest(id: string): Promise<boolean | null> {
  return remembered(`contest:${id}`, async () => (await apiGet(`/contests/${encodeURIComponent(id)}`), true));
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

/** /places/[slug]/funds: only a local body has the page. */
export function hasFundsPage(slug: string): Promise<boolean | null> {
  return remembered(`funds:${slug}`, async () => (await findPlace(slug))?.type === "local_body");
}

/**
 * /ward/[slug]: "<local body slug>-<year>-ward-<number>", where the local body has that ward in that delimitation. False
 * for an address without a year: movedPlace knows where it leads.
 */
export async function isKnownWard(slug: string): Promise<boolean | null> {
  const parsed = parseWardSlug(slug);
  if (!parsed?.year) return false;
  return remembered(`ward:${slug}`, async () => {
    const places = await apiGet<PlaceListItem[]>("/places", { slug: parsed.localBodySlug });
    const localBody = places.find((p) => p.type === "local_body");
    if (!localBody) return false;
    const wards = await apiGet<WardRow[]>(`/places/${localBody.id}/wards`);
    return findWard(wards, parsed) !== undefined;
  });
}

const LOCAL_BODY_KINDS = ["grama-panchayat", "municipality", "corporation"];

/**
 * The page a place or ward slug with no record has moved to (#54): the API's local body slugs gained their kind
 * (alangad → alangad-grama-panchayat), and ward addresses their delimitation year (#58: alangad-ward-1 and
 * alangad-grama-panchayat-ward-1 → alangad-grama-panchayat-2025-ward-1, the newest year the API has). False when no local
 * body, or more than one, has the name, or it has no such ward.
 */
export function movedPlace(kind: "place" | "ward", slug: string): Promise<string | false | null> {
  return remembered<string | false>(`moved:${kind}:${slug}`, async () => {
    const ward = kind === "ward" ? parseWardSlug(slug) : null;
    if (kind === "ward" && !ward) return false;
    const name = ward?.localBodySlug ?? slug;
    const bodiesNamed = async (slugs: string[]) =>
      (await Promise.all(slugs.map((s) => apiGet<PlaceListItem[]>("/places", { slug: s })))).flat().filter((p) => p.type === "local_body");
    let bodies = ward ? await bodiesNamed([name]) : [];
    if (bodies.length === 0) bodies = await bodiesNamed(LOCAL_BODY_KINDS.map((k) => `${name}-${k}`));
    if (bodies.length !== 1) return false;
    const [body] = bodies;
    if (!ward) return routes.place(body.slug);
    const row = findWard(await apiGet<WardRow[]>(`/places/${body.id}/wards`), ward);
    const to = row && wardSlug(body.slug, row.id);
    return to && to !== slug ? routes.ward(to) : false;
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

/** /changes?id=: the log answers 404 for an unknown record, or one with nothing public. The page's own request, so it is read once. */
export function hasChanges(id: string): Promise<boolean | null> {
  return remembered(`changes:${id}`, async () => (await apiGet("/changes", { order: "newest", id, limit: 20 }), true));
}

/** /source/[hash12]: GET /records/{hash12} answers 404 for an unknown or hidden source. */
export function isKnownSource(hash12: string): Promise<boolean | null> {
  const key = hash12.toLowerCase();
  return remembered(`source:${key}`, async () => (await apiGet(`/records/${key}`), true));
}
