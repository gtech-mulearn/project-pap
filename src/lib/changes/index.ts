import { CHANGE_FIELDS, CHANGE_KINDS } from "@/data/change-labels";
import { liveCopy } from "@/data/live-copy";
import { formatCount, formatPaise, localize, localizeFact, same } from "@/lib/api/format";
import { getChangesPage, getPerson, getPlace, getWork, listParties } from "@/lib/api/services";
import { placeSlug, wardSlug } from "@/lib/api/slugs";
import type { ChangeApi } from "@/lib/api/types";
import { formatDate } from "@/lib/dates";
import { t, type Lang, type Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";

/** The public change log (/changes, #114): the filters and the place in the list live in the address. */

export type ChangesQuery = Partial<Record<"type" | "corrections" | "id" | "after", string | string[]>>;
export type ChangesFilters = { type: string; corrections: boolean; id: string; after: string };

/** The page a change's record has here, and its name when the API gave one. */
export type RecordLink = { name: Localized | null; href: string };
export type ChangeRow = { change: ChangeApi; record: RecordLink | null };
export type ChangesPage = { filters: ChangesFilters; rows: ChangeRow[]; total: number; next: string | null };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/** An unknown kind counts as "All", as on Browse. */
export function readFilters(query: ChangesQuery): ChangesFilters {
  const type = first(query.type);
  return {
    type: Object.hasOwn(CHANGE_KINDS, type) ? type : "",
    corrections: first(query.corrections) === "true",
    id: first(query.id),
    after: first(query.after),
  };
}

export const changesHref = ({ type, corrections, id, after }: Partial<ChangesFilters>) =>
  routes.changes({ type, corrections: corrections ? "true" : undefined, id, after });

export async function readRecord({ type, id }: Pick<ChangeApi, "type" | "id">): Promise<RecordLink | null> {
  switch (type) {
    case "person": {
      const person = await getPerson(id);
      return person && { name: localize({ en: person.name.en?.value, ml: person.name.ml?.value }), href: routes.person(id) };
    }
    case "work": {
      const work = await getWork(id);
      return work && { name: work.title && localizeFact(work.title), href: routes.project(id) };
    }
    case "promise":
      return { name: null, href: routes.promiseById(id) };
    case "party":
    case "front": {
      const party = (await listParties()).find((p) => p.id === id);
      return party ? { name: localize(party.name), href: routes.party(party.slug) } : null;
    }
    case "constituency":
    case "local_body": {
      const place = await getPlace(id);
      return place && { name: place.name && localizeFact(place.name), href: routes.place(placeSlug(place)) };
    }
    case "ward": {
      const ward = await getPlace(id);
      const slug = ward?.local_body?.slug && wardSlug(ward.local_body.slug, id);
      if (!slug || !ward?.local_body || !ward.number) return null;
      const [body, number] = [localize(ward.local_body.name), liveCopy.ward(ward.number)];
      return {
        name: { en: `${number.en}, ${body.en}`, ml: `${number.ml}, ${body.ml}` },
        href: routes.ward(slug),
      };
    }
    default:
      return null; // a term, a case, a step: part of another record, with no page of its own
  }
}

/** One page of the log, newest first. Throws ApiError when the log cannot be read (404: no such record). */
export async function loadChanges(query: ChangesQuery): Promise<ChangesPage> {
  const filters = readFilters(query);
  const { data, meta, links } = await getChangesPage(filters.type, filters.corrections, filters.id, filters.after);
  // At most one read per record on the page. A name that cannot be read is left out; the change itself still shows.
  const records = new Map(data.map((change) => [change.id, change]));
  const read = new Map(
    await Promise.all([...records].map(async ([id, change]) => [id, await readRecord(change).catch(() => null)] as const)),
  );
  return {
    filters,
    rows: data.map((change) => ({ change, record: read.get(change.id) ?? null })),
    total: meta.total ?? data.length,
    next: links?.next ? new URL(links.next, "http://api").searchParams.get("after") : null,
  };
}

/** "normal_others" → "Normal others". */
const words = (code: string) => code.replace(/_(code|id|ids|on)$/, "").replace(/[_.]/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export const kindLabel = (type: string): Localized => CHANGE_KINDS[type] ?? same(words(type));

/** "title.ml" is the title, in Malayalam. */
function splitField(field: string): { base: string; textLang: Lang | null } {
  const m = field.match(/^(.+)\.(en|ml)$/);
  return m ? { base: m[1], textLang: m[2] as Lang } : { base: field, textLang: null };
}

export function fieldLabel(field: string, lang: Lang): string {
  const { base, textLang } = splitField(field);
  const label = (CHANGE_FIELDS[base] ?? same(words(base)))[lang];
  return textLang ? `${label} (${t(lang, `changes.in_${textLang}`)})` : label;
}

export const fieldLang = (field: string) => splitField(field).textLang ?? undefined;

/** A value as the log holds it, made readable; null when there is none. Codes without a translation stay in English. */
export function valueText(field: string, value: unknown, lang: Lang): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (Array.isArray(value)) return value.map((item) => valueText(field, item, lang)).filter(Boolean).join(", ") || null;
  if (typeof value === "boolean") return t(lang, value ? "changes.yes" : "changes.no");
  if (typeof value === "object") return JSON.stringify(value);
  if (typeof value === "number") {
    if (field.endsWith("_paise")) return formatPaise(value, lang);
    if (field.endsWith("financial_year_start")) return `${value}-${String((value + 1) % 100).padStart(2, "0")}`;
    return field.endsWith("_code") ? String(value) : formatCount(value);
  }
  const text = String(value);
  if (field.endsWith("_on") && /^\d{4}-\d{2}-\d{2}$/.test(text)) return formatDate(text, lang);
  if (field === "topic_code" && lang === "ml" && liveCopy.topics[text]) return liveCopy.topics[text];
  return field.endsWith("_code") ? words(text) : text;
}
