import { CHANGE_FIELDS, CHANGE_KINDS } from "@/data/change-labels";
import { MORE_FIELDS, MORE_KINDS } from "@/data/contribution-labels";
import { liveCopy, roleLabel } from "@/data/live-copy";
import { both, factValue, formatCount, formatPaise, localize, same } from "@/lib/api/format";
import { getAffidavit, getChangesPage, getWork } from "@/lib/api/services";
import type { ChangeApi } from "@/lib/api/types";
import { formatDate } from "@/lib/dates";
import { t, type Lang, type Localized } from "@/lib/i18n";
import { ownerPage, recordName, type RecordLink } from "@/lib/record-links";
import { routes } from "@/lib/routes";

/** The public change log (/changes, #114): the filters and the place in the list live in the address. */

export type ChangesQuery = Partial<Record<"type" | "corrections" | "id" | "after", string | string[]>>;
export type ChangesFilters = { type: string; corrections: boolean; id: string; after: string };

export type ChangeRow = { change: ChangeApi; record: RecordLink | null };
/** Names of the records that values point at, by ID. */
export type RecordNames = ReadonlyMap<string, Localized>;
export type ChangesPage = {
  filters: ChangesFilters;
  rows: ChangeRow[];
  names: RecordNames;
  /** Criminal cases of this page that are not shown (see casePages). */
  leftOut: number;
  /** The API's count, with the entries left out. */
  total: number;
  next: string | null;
};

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

const isId = (value: unknown): value is string => typeof value === "string" && /^(pap|ocd)-/.test(value);

/** Each key's answer, read at the same time; a failed read is null, so it never breaks the page. */
async function readAll<T>(keys: Iterable<string>, read: (key: string) => Promise<T | null>): Promise<Map<string, T | null>> {
  return new Map(await Promise.all([...new Set(keys)].map(async (key) => [key, await read(key).catch(() => null)] as const)));
}

const affidavitOf = (caseId: string) => caseId.split("#case:")[0];

/**
 * The title and declaration page of each criminal case that may be shown: one its affidavit still lists, whose person
 * is certain. The log also keeps cases since taken out, maybe because they were wrong: their old values must not stand
 * beside a name. One request per affidavit, for all its cases.
 */
async function casePages(caseIds: string[]): Promise<Map<string, RecordLink>> {
  const affidavits = await readAll(caseIds.map(affidavitOf), getAffidavit);
  const pages = new Map<string, RecordLink>();
  for (const id of caseIds) {
    const affidavit = affidavits.get(affidavitOf(id));
    const listed = affidavit?.cases?.find((c) => c.id === id);
    const person = affidavit?.person;
    if (!listed || !person || person.id !== /#(pap-person:[0-9a-f-]+)/.exec(id)?.[1]) continue;
    const [name, election] = [localize(person.name), localize(affidavit.election?.name)];
    if (!name.en || !election.en) continue;
    const number = factValue(listed.case_number);
    pages.set(id, {
      name: both((lang) => {
        const vars = { election: election[lang], person: name[lang] };
        return number ? t(lang, "changes.case_of", { ...vars, number }) : t(lang, "changes.case_of_unnumbered", vars);
      }),
      href: routes.personDeclaration(person.id),
    });
  }
  return pages;
}

export const isCase = ({ type }: Pick<ChangeApi, "type">) => type === "affidavit_case";

/** A case, or an affidavit's own count of cases or convictions: shown only with the caution about pending cases. */
export const isAboutCases = (change: Pick<ChangeApi, "type" | "field">) =>
  isCase(change) || /^declared_(case|conviction)_count$/.test(change.field);

/** The most people and places named in a page's values, one request each; the parties are one list. */
const MAX_NAMES = 20;

/** The names of the people, parties, places and funds that these changes' values point at. */
async function valueNames(changes: ChangeApi[]): Promise<RecordNames> {
  const ids = [...new Set(changes.flatMap(({ old_value, new_value }) => [old_value, new_value].flat()).filter(isId))];
  const isParty = (id: string) => /^pap-(party|front):/.test(id);
  // A fund has no address of its own: its name is in the answer of the project that names it, read for the link anyway.
  const works = changes.filter(({ type, field }) => type === "work" && field === "scheme_id").map(({ id }) => id);
  const [names, funds] = await Promise.all([
    readAll([...ids.filter(isParty), ...ids.filter((id) => !isParty(id)).slice(0, MAX_NAMES)], recordName),
    readAll(works, async (id) => (await getWork(id))?.fund ?? null),
  ]);
  for (const fund of funds.values()) if (fund?.id) names.set(fund.id, localize(fund.name));
  return new Map([...names].filter((entry): entry is [string, Localized] => !!entry[1]?.en));
}

/** One page of the log, newest first. Throws ApiError when the log cannot be read (404: no such record). */
export async function loadChanges(query: ChangesQuery): Promise<ChangesPage> {
  const filters = readFilters(query);
  const { data, meta, links } = await getChangesPage(filters.type, filters.corrections, filters.id, filters.after);
  const types = new Map(data.filter((change) => !isCase(change)).map(({ id, type }) => [id, type]));
  // At most one read per record on the page. A name that cannot be read is left out; the change itself still shows.
  const [pages, cases, names] = await Promise.all([
    readAll(types.keys(), (id) => ownerPage({ type: types.get(id)!, id })),
    casePages(data.filter(isCase).map(({ id }) => id)),
    valueNames(data),
  ]);
  const shown = data.filter((change) => !isCase(change) || cases.has(change.id));
  return {
    filters,
    rows: shown.map((change) => ({ change, record: (isCase(change) ? cases : pages).get(change.id) ?? null })),
    names,
    leftOut: data.length - shown.length,
    total: meta.total ?? data.length,
    // The API's own cursor, not the last row shown: nothing is skipped or repeated when rows are left out.
    next: links?.next ? new URL(links.next, "http://api").searchParams.get("after") : null,
  };
}

/**
 * The office that a term's ID names: "pap-term:<place>#vice_president@2025-2030" → "Vice president". Null when the ID
 * names none. A standing committee's post is left out too: its label alone ("Chairperson") reads as the place's own.
 */
export function officeOf({ type, id }: Pick<ChangeApi, "type" | "id">): Localized | null {
  const role = type === "office_term" ? /^pap-term:[^@#]+#([a-z]+(?:_[a-z]+)*)(?::[^@]*)?@/.exec(id)?.[1] : undefined;
  return role && !/^(unknown|other)$|^standing_committee/.test(role) ? roleLabel(role) : null;
}

/** "normal_others" → "Normal others". */
const words = (code: string) => code.replace(/_(code|id|ids|on)$/, "").replace(/[_.]/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export const kindLabel = (type: string): Localized => CHANGE_KINDS[type] ?? MORE_KINDS[type] ?? same(words(type));

/** "title.ml" is the title, in Malayalam. */
function splitField(field: string): { base: string; textLang: Lang | null } {
  const m = field.match(/^(.+)\.(en|ml)$/);
  return m ? { base: m[1], textLang: m[2] as Lang } : { base: field, textLang: null };
}

export function fieldLabel(field: string, lang: Lang): string {
  const { base, textLang } = splitField(field);
  const label = (CHANGE_FIELDS[base] ?? MORE_FIELDS[base] ?? same(words(base)))[lang];
  return textLang ? `${label} (${t(lang, `changes.in_${textLang}`)})` : label;
}

export const fieldLang = (field: string) => splitField(field).textLang ?? undefined;

/** The language a name or label is written in: one without Malayalam is shown in English on the Malayalam page. */
export const writtenIn = (text: string): Lang => (/[\u0d00-\u0d7f]/.test(text) ? "ml" : "en");

const IDS = /((?<![\w/.-])(?:pap|ocd)-[^\s"'<>]*[^\s"'<>.,;:!?)\]}])/;

/**
 * Text with each record's ID replaced by its name, or by "A record on file": an ID says nothing to a reader. In parts,
 * because a name can be in another language than the text around it; `nameLang` is set on the names only.
 */
export const textParts = (text: string, lang: Lang, names?: RecordNames): { text: string; nameLang?: Lang }[] =>
  text.split(IDS).map((part, i) => {
    if (i % 2 === 0) return { text: part }; // split puts the IDs at the odd places
    const name = names?.get(part)?.[lang] || t(lang, "changes.on_file");
    return { text: name, nameLang: writtenIn(name) };
  });

const withoutIds = (text: string, lang: Lang, names?: RecordNames) => textParts(text, lang, names).map((part) => part.text).join("");

/** A value as the log holds it, made readable; null when there is none. Codes without a translation stay in English. */
export function valueText(field: string, value: unknown, lang: Lang, names?: RecordNames): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (Array.isArray(value)) return value.map((item) => valueText(field, item, lang, names)).filter(Boolean).join(", ") || null;
  if (typeof value === "boolean") return t(lang, value ? "changes.yes" : "changes.no");
  if (typeof value === "object") return withoutIds(JSON.stringify(value), lang, names);
  if (typeof value === "number") {
    if (field.endsWith("_paise")) return formatPaise(value, lang);
    if (field.endsWith("financial_year_start")) return `${value}-${String((value + 1) % 100).padStart(2, "0")}`;
    return field.endsWith("_code") ? String(value) : formatCount(value);
  }
  const text = withoutIds(String(value), lang, names);
  if (field.endsWith("_on") && /^\d{4}-\d{2}-\d{2}$/.test(text)) return formatDate(text, lang);
  if (field === "topic_code" && lang === "ml" && liveCopy.topics[text]) return liveCopy.topics[text];
  return field.endsWith("_code") ? words(text) : text;
}
