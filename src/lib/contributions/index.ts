import { MORE_FIELDS, MORE_KINDS } from "@/data/contribution-labels";
import { apiGetEnvelope } from "@/lib/api/client";
import { both, localizeFact } from "@/lib/api/format";
import { placeName } from "@/lib/api/adapters/common";
import { getContest, getPromise, getSourceRecord } from "@/lib/api/services";
import { fieldLabel, kindLabel, readRecord, type RecordLink } from "@/lib/changes";
import { t, type Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";

/** What was done to the facts (/contributors, #139), from GET /contributions. The API sends no names, and none are shown. */

export const ACTIONS = ["collected", "corrected", "checked"] as const;
type Action = (typeof ACTIONS)[number];

type ContributionApi = { id: string; action: Action; field: string; on: string; record: { id: string; type: string } };

/** One row, ready to draw: "Show more" sends rows to the browser, which has no access to the API. */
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
export type ContributionsPage = { action: Action | ""; rows: ContributionRow[]; total: number | null; next: string | null };

/** An unknown action counts as everything. */
export function readAction(value: unknown): Action | "" {
  const action = Array.isArray(value) ? value[0] : value;
  return ACTIONS.find((known) => known === action) ?? "";
}

/** As the change log links a record, but a promise is linked only when its page exists, and a seat's election and a source have pages too. */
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
  return readRecord({ type, id });
}

/** "votes_total" and "qualification.en" in plain words, in both languages. */
function fieldName(field: string): Localized {
  const [, base, textLang] = /^(.+?)(?:\.(en|ml))?$/.exec(field) ?? [];
  const label = MORE_FIELDS[base];
  if (!label) return both((lang) => fieldLabel(field, lang));
  return both((lang) => (textLang ? `${label[lang]} (${t(lang, `changes.in_${textLang as "en" | "ml"}`)})` : label[lang]));
}

/** One page of the list, newest first; `after` is from the last page's `next`. Throws ApiError when it cannot be read. */
export async function loadContributions(action: Action | "", after?: string): Promise<ContributionsPage> {
  const { data, meta, links } = await apiGetEnvelope<ContributionApi[]>("/contributions", {
    order: "newest",
    action: action || undefined,
    after,
    limit: 20,
  });
  // At most one read per record on the page. A record that cannot be read is shown without a link.
  const records = new Map(data.map(({ record }) => [record.id, record]));
  const pages = new Map(
    await Promise.all([...records].map(async ([id, record]) => [id, await recordPage(record).catch(() => null)] as const)),
  );
  return {
    action,
    rows: data.map(({ id, action: done, field, on, record }) => ({
      key: `${done}:${id}`,
      action: both((lang) => (readAction(done) ? t(lang, `contributions.${done}`) : done)),
      kind: MORE_KINDS[record.type] ?? kindLabel(record.type),
      field: fieldName(field),
      on,
      recordId: record.id,
      record: pages.get(record.id) ?? null,
    })),
    // The dev API's checks are test marks, so neither their number nor a total that holds them is shown.
    total: action === "collected" || action === "corrected" ? (meta.total ?? null) : null,
    next: links?.next ? new URL(links.next, "http://api").searchParams.get("after") : null,
  };
}
