import { MORE_FIELDS, MORE_KINDS } from "@/data/contribution-labels";
import { ApiError } from "@/lib/api/client";
import { both, localizeFact } from "@/lib/api/format";
import { placeName } from "@/lib/api/adapters/common";
import { getContest, getContributionsPage, getPlace, getPromise, getSourceRecord } from "@/lib/api/services";
import type { ContributionApi } from "@/lib/api/types";
import { fieldLabel, kindLabel, readRecord, type RecordLink } from "@/lib/changes";
import { t, type Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";

/**
 * What was done to the facts (/contributors, #139), from GET /contributions: the filter and the place in the list live
 * in the address. The API does not say who did it, and nobody is named as having done it.
 */

export const ACTIONS = ["collected", "corrected", "checked"] as const;
type Action = (typeof ACTIONS)[number];

export type ContributionsQuery = Partial<Record<"action" | "after", string | string[]>>;
export type ContributionsFilters = { action: Action | ""; after: string };

/** One row, ready to draw. */
export type ContributionRow = {
  key: string;
  /** The API's word for it, in the reader's language when it is one of ACTIONS. */
  action: Localized;
  kind: Localized;
  field: Localized;
  on: string;
  recordId: string;
  /** The record's page here; null when it has none. */
  record: RecordLink | null;
};
export type ContributionsPage = {
  filters: ContributionsFilters;
  rows: ContributionRow[];
  total: number | null;
  next: string | null;
  /** The address's `after` is no place in the list. */
  lost: boolean;
};

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const knownAction = (value: string): Action | "" => ACTIONS.find((known) => known === value) ?? "";

/** An unknown action counts as everything. */
export const readFilters = (query: ContributionsQuery): ContributionsFilters => ({
  action: knownAction(first(query.action)),
  after: first(query.after),
});

export const contributionsHref = ({ action, after }: Partial<ContributionsFilters>) => routes.contributions({ action, after });

/** Kinds of place with a page. A district has none, and its slug can be a seat's too ("ernakulam"). */
const PLACE_PAGES: readonly string[] = ["ward", "local_body", "assembly_constituency", "lok_sabha_constituency"];

/**
 * As the change log links a record, but a promise is linked only when its page exists, and a seat's election and a source
 * have pages too. A part of an affidavit and a candidacy lead to their person, a boundary to its place: their IDs hold the ID.
 */
async function recordPage({ type, id }: ContributionApi["record"]): Promise<RecordLink | null> {
  if (type === "promise") {
    const promise = await getPromise(id);
    return promise && { name: promise.text && localizeFact(promise.text), href: routes.promiseById(id) };
  }
  if (type === "contest") {
    const contest = await getContest(id);
    return contest && { name: placeName(contest.seat), href: routes.result(id) };
  }
  if (type === "source_record") {
    // pap-src:link:<sha256>: a source's address is the first 12 characters.
    const hash12 = /:([0-9a-f]{12})[0-9a-f]*$/.exec(id)?.[1];
    return hash12 && (await getSourceRecord(hash12)) ? { name: null, href: routes.record(hash12) } : null;
  }
  if (/^(affidavit|candidacy)/.test(type)) {
    const person = /#(pap-person:[0-9a-f-]+)/.exec(id)?.[1];
    return person ? readRecord({ type: "person", id: person }) : null;
  }
  if (type === "boundary") {
    const placeId = /^pap-boundary:([^@#]+)/.exec(id)?.[1];
    const place = placeId && (await getPlace(placeId));
    if (!place || !PLACE_PAGES.includes(place.type)) return null;
    return readRecord({ type: place.type === "ward" ? "ward" : "local_body", id: place.id });
  }
  return readRecord({ type, id });
}

/** "votes_total" and "qualification.en" in plain words, in both languages. */
function fieldName(field: string): Localized {
  const [, base, textLang] = /^(.+?)(?:\.(en|ml))?$/.exec(field) ?? [];
  const label = MORE_FIELDS[base];
  if (!label) return both((lang) => fieldLabel(field, lang));
  return both((lang) => (textLang ? `${label[lang]} (${t(lang, `changes.in_${textLang as "en" | "ml"}`)})` : label[lang]));
}

/** One page of the list, newest first. Throws ApiError when it cannot be read. */
export async function loadContributions(query: ContributionsQuery): Promise<ContributionsPage> {
  const filters = readFilters(query);
  const { action, after } = filters;
  const answer = await getContributionsPage(action, after).catch((error) => {
    // The action is always one the API knows, so what it refuses (429: too many requests) is `after`.
    if (after && error instanceof ApiError && error.status >= 400 && error.status < 500 && error.status !== 429) return null;
    throw error;
  });
  if (!answer) return { filters, rows: [], total: null, next: null, lost: true };
  const { data, meta, links } = answer;
  // At most one read per record on the page. A record that cannot be read is shown without a link.
  const records = new Map(data.map(({ record }) => [record.id, record]));
  const pages = new Map(
    await Promise.all([...records].map(async ([id, record]) => [id, await recordPage(record).catch(() => null)] as const)),
  );
  return {
    filters,
    rows: data.map(({ id, action: done, field, on, record }) => ({
      key: `${done}:${id}`,
      action: both((lang) => (knownAction(done) ? t(lang, `contributions.${done as Action}`) : done)),
      kind: MORE_KINDS[record.type] ?? kindLabel(record.type),
      field: fieldName(field),
      on,
      recordId: record.id,
      record: pages.get(record.id) ?? null,
    })),
    // The dev API's checks are test marks, so neither their number nor a total that holds them is shown.
    total: action === "collected" || action === "corrected" ? (meta.total ?? null) : null,
    next: links?.next ? new URL(links.next, "http://api").searchParams.get("after") : null,
    lost: false,
  };
}
