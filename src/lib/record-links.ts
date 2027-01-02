import { liveCopy } from "@/data/live-copy";
import { placeName } from "@/lib/api/adapters/common";
import { localize, localizeFact } from "@/lib/api/format";
import { getContest, getPerson, getPlace, getPromise, getSourceRecord, getWork, listParties } from "@/lib/api/services";
import { placeSlug, wardSlug } from "@/lib/api/slugs";
import type { ContributionApi } from "@/lib/api/types";
import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";

/** The page a record has here, for the lists that name records by ID (/changes and /contributors). */

/** `name`: null when the API gave none. */
export type RecordLink = { name: Localized | null; href: string };

/** Kinds of place with a page. A district has none, and its slug can be a seat's too ("ernakulam"). */
const PLACE_PAGES: readonly string[] = ["ward", "local_body", "assembly_constituency", "lok_sabha_constituency"];

type Place = NonNullable<Awaited<ReturnType<typeof getPlace>>>;

/** "Ward 3, Alangad", or the place's own name. */
function placeText(place: Place): Localized | null {
  if (place.type !== "ward") return place.name && localizeFact(place.name);
  if (!place.local_body || !place.number) return null;
  const [body, number] = [localize(place.local_body.name), liveCopy.ward(place.number)];
  return { en: `${number.en}, ${body.en}`, ml: `${number.ml}, ${body.ml}` };
}

async function placePage(id: string): Promise<RecordLink | null> {
  const place = await getPlace(id);
  if (!place || !PLACE_PAGES.includes(place.type)) return null;
  const name = placeText(place);
  if (place.type !== "ward") return { name, href: routes.place(placeSlug(place)) };
  const slug = place.local_body?.slug && wardSlug(place.local_body.slug, id);
  return slug && name ? { name, href: routes.ward(slug) } : null;
}

async function personPage(id: string): Promise<RecordLink | null> {
  const person = await getPerson(id);
  return person && { name: localize({ en: person.name.en?.value, ml: person.name.ml?.value }), href: routes.person(id) };
}

async function partyPage(id: string): Promise<RecordLink | null> {
  const party = (await listParties()).find((p) => p.id === id);
  return party ? { name: localize(party.name), href: routes.party(party.slug) } : null;
}

async function workPage(id: string): Promise<RecordLink | null> {
  const work = await getWork(id);
  return work && { name: work.title && localizeFact(work.title), href: routes.project(id) };
}

async function promisePage(id: string): Promise<RecordLink | null> {
  const promise = await getPromise(id);
  return promise && { name: promise.text && localizeFact(promise.text), href: routes.promiseById(id) };
}

/**
 * The record's own page; null when it has none, or the ID names no certain owner. A part of an affidavit and a candidacy
 * lead to their person, a boundary to its place: their IDs hold the ID.
 */
export async function recordPage({ type, id }: ContributionApi["record"]): Promise<RecordLink | null> {
  switch (type) {
    case "person":
      return personPage(id);
    case "work":
      return workPage(id);
    case "promise":
      return promisePage(id);
    case "party":
    case "front":
      return partyPage(id);
    case "constituency":
    case "local_body":
    case "ward":
      return placePage(id);
    case "contest": {
      const contest = await getContest(id);
      return contest && { name: placeName(contest.seat), href: routes.result(id) };
    }
    case "source_record": {
      // pap-src:link:<sha256>: a source's address is the first 12 characters.
      const hash12 = /:([0-9a-f]{12})[0-9a-f]*$/.exec(id)?.[1];
      return hash12 && (await getSourceRecord(hash12)) ? { name: null, href: routes.record(hash12) } : null;
    }
    case "boundary": {
      const place = /^pap-boundary:([^@#]+)/.exec(id)?.[1];
      return place ? placePage(place) : null;
    }
  }
  if (!/^(affidavit|candidacy)/.test(type)) return null; // an election, a district, a fund: no page of its own
  const person = /#(pap-person:[0-9a-f-]+)/.exec(id)?.[1];
  return person ? personPage(person) : null;
}

/** More records that are part of another one, whose ID theirs holds: a term of its place, a step of its project, … */
const OWNERS: Record<string, [ownerId: RegExp, page: (id: string) => Promise<RecordLink | null>]> = {
  person_link: [/^pap-personlink:(pap-person:[0-9a-f-]+)#/, personPage],
  office_term: [/^pap-term:([^@#]+)#/, placePage],
  legislature_term: [/^pap-legislature:([^@#]+)#/, placePage],
  place_overlap: [/^pap-overlap:([^@#]+)@/, placePage],
  money_event: [/^pap-moneyevent:([^#]+)#/, (id) => workPage(`pap-work:${id}`)],
  evidence_link: [/^pap-evidence:([^#]+#[^#]+@[^#]+#[^#]+)#/, (id) => promisePage(`pap-promise:${id}`)],
  government_claim: [/^pap-govclaim:(pap-promise:[^#]+#[^#]+@[^#]+#[^#]+)#/, promisePage],
  front_membership: [/#(pap-party:[^@#]+)@/, partyPage],
  manifesto: [/^pap-manifesto:[^#]+#(pap-(?:party|front):[^@#]+)@/, partyPage],
};

/** The record's page as recordPage gives it, or its owner's. Only /changes links these owners; /contributors does not. */
export async function ownerPage(record: ContributionApi["record"]): Promise<RecordLink | null> {
  if (!Object.hasOwn(OWNERS, record.type)) return recordPage(record);
  const [ownerId, page] = OWNERS[record.type];
  const owner = ownerId.exec(record.id)?.[1];
  return owner ? page(owner) : null;
}

/** The name of the person, party, front or place with this ID, with or without a page; null for any other record. */
export async function recordName(id: string): Promise<Localized | null> {
  if (id.startsWith("pap-person:")) return (await personPage(id))?.name ?? null;
  if (/^pap-(party|front):/.test(id)) return (await partyPage(id))?.name ?? null;
  const place = id.startsWith("ocd-division/") ? await getPlace(id) : null;
  return place && placeText(place);
}
