import { ApiError } from "@/lib/api/client";
import { both } from "@/lib/api/format";
import { getContributionsPage } from "@/lib/api/services";
import { fieldLabel, kindLabel } from "@/lib/changes";
import { t, type Localized } from "@/lib/i18n";
import { recordPage, type RecordLink } from "@/lib/record-links";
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
      kind: kindLabel(record.type),
      field: both((lang) => fieldLabel(field, lang)),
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
