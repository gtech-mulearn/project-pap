import type { LinkRowData, PersonData } from "@/components/sections/places/places.types";
import { liveCopy } from "@/data/live-copy";
import { joinParts, personRow } from "@/lib/api/adapters/common";
import { statusLabel, topicLabel } from "@/lib/api/adapters/records";
import { awaitsCheck, formatCount, formatPaise, localize, localizeFact, officeTermRange, factValue, same } from "@/lib/api/format";
import {
  getManifesto,
  getPeoplePage,
  getWorksPage,
  listDepartments,
  listElections,
  listManifestos,
  listParties,
  listTopicPromises,
  placeIndex,
  sharedPersonSlugs,
} from "@/lib/api/services";
import { placeSlug } from "@/lib/api/slugs";
import type { Level, ManifestoDetailApi, PartyListItem, PersonListItem, PromiseApi, Representative, Work } from "@/lib/api/types";
import { mapLocalized, t, type Localized, type MessageKey } from "@/lib/i18n";
import { routes } from "@/lib/routes";

/** Browse (/browse, #137): one list page for five categories. The category, filters and page all live in the address. */
export const CATEGORIES = ["people", "parties", "topics", "departments", "money"] as const;
export type Category = (typeof CATEGORIES)[number];

export type FilterName = "place" | "party" | "topic" | "department" | "year";
export type FilterOption = { value: string; label: Localized; group?: Localized };
/** `value` "" = not filtered. */
export type Filter = { name: FilterName; value: string; options: FilterOption[] };

/** A list row and the source record (12-character hash) it is from, when the API names one. */
export type BrowseRow = { source?: string } & ({ person: PersonData; former: boolean } | { link: LinkRowData });

export type BrowsePage = {
  category: Category;
  filters: Filter[];
  rows: BrowseRow[];
  total: number;
  totalKey: MessageKey;
  /** Sum over every matching work, not only this page; null when the API cannot add it up. */
  sanctionedPaise?: number | null;
  page: number;
  pages: number;
};

/** Each person row may need one more API read (a shared slug), and a Worker allows 50 per request. */
export const PAGE_SIZE = 20;

export type BrowseQuery = Partial<Record<FilterName | "category" | "page", string | string[]>>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const msg = (key: MessageKey, vars?: Record<string, string | number>) => mapLocalized((lang) => t(lang, key, vars));

export function readCategory(query: BrowseQuery): Category {
  return CATEGORIES.find((c) => c === first(query.category)) ?? "people";
}

function readPage(query: BrowseQuery): number {
  const page = Number(first(query.page));
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

/** A filter with the address's value, or "" when that is not one of the options (the form then shows "All"). */
function filter(name: FilterName, query: BrowseQuery, options: FilterOption[]): Filter {
  const value = first(query[name]);
  return { name, value: options.some((o) => o.value === value) ? value : "", options };
}

async function placeFilter(query: BrowseQuery) {
  const { lokSabha, assembly, localBodies } = await placeIndex();
  const places = [...lokSabha, ...assembly, ...localBodies];
  const options = places.map((p) => ({ value: placeSlug(p), label: localizeFact(p.name), group: liveCopy.placeTypes[p.type] }));
  const place = filter("place", query, options);
  return { place, placeId: places.find((p) => placeSlug(p) === place.value)?.id };
}

const partyOption = (p: PartyListItem): FilterOption => {
  const short = localize(p.short_name);
  return { value: p.slug, label: mapLocalized((lang) => (p.name[lang] ? `${short[lang]} · ${p.name[lang]}` : short[lang])) };
};

/** Every year from the first election on record to this one, newest first. */
async function years(label: (year: number) => string): Promise<FilterOption[]> {
  const from = Math.min(...(await listElections()).map((e) => e.year));
  const now = new Date().getFullYear();
  return Number.isFinite(from) ? Array.from({ length: now - from + 1 }, (_, i) => ({ value: String(now - i), label: same(label(now - i)) })) : [];
}

const financialYear = (year: number) => `${year}-${String((year + 1) % 100).padStart(2, "0")}`;

const paged = (total: number, page: number) => ({ total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) });
const onePage = (rows: BrowseRow[]) => ({ rows, total: rows.length, page: 1, pages: 1 });

// ---- People

function personItem(holder: PersonListItem, shared: ReadonlySet<string>): BrowseRow {
  const row = personRow({ ...holder, for_place: holder.place } as Representative, shared);
  const term = officeTermRange(holder.term, factValue(holder.start_on), holder.end_on);
  // "Councillor, Ward 5" repeats in every local body: name the body too.
  const body = holder.level === "ward_member" && holder.local_body?.name ? [localize(holder.local_body.name)] : [];
  return {
    person: { ...row, role: joinParts([row.role, ...body, ...(term ? [liveCopy.term(term)] : [])]) },
    former: holder.is_current === false,
    source: (holder.start_on ?? holder.party)?.source,
  };
}

async function people(query: BrowseQuery) {
  const [{ place, placeId }, parties, yearOptions] = await Promise.all([placeFilter(query), listParties(), years(String)]);
  // Nobody holds a seat for a front, so only parties are offered.
  const onlyParties = parties.filter((p) => p.kind === "party");
  const party = filter("party", query, [...onlyParties.map(partyOption), { value: "independent", label: msg("browse.independent") }]);
  const year = filter("year", query, yearOptions);
  const partyId = onlyParties.find((p) => p.slug === party.value)?.id ?? party.value;
  const page = readPage(query);
  const { data, meta } = await getPeoplePage(placeId, partyId, year.value, PAGE_SIZE, (page - 1) * PAGE_SIZE);
  const shared = await sharedPersonSlugs(data.map((holder) => holder.person.slug));
  return {
    filters: [place, party, year],
    rows: data.map((holder) => personItem(holder, shared)),
    ...paged(meta.total ?? data.length, page),
    totalKey: "browse.count_people" as const,
  };
}

// ---- Parties

const SEATS: Level[] = ["mp", "mla", "local_body_head", "ward_member"];

/** Every party gets the same row, in the API's alphabetical order: never ranked by seats (rule 9). */
function partyItem(party: PartyListItem): BrowseRow {
  const seats = SEATS.flatMap((level) => {
    const count = party.seats[level];
    return count ? [mapLocalized((lang) => `${t(lang, `party.seat_${level}` as MessageKey)}: ${formatCount(count)}`)] : [];
  });
  return {
    link: {
      id: party.id,
      icon: "doc",
      title: partyOption(party).label,
      caption: seats.length > 0 ? joinParts(seats) : msg("browse.no_seats"),
      href: routes.party(party.slug),
    },
  };
}

async function parties(query: BrowseQuery) {
  const { place, placeId } = await placeFilter(query);
  return { filters: [place], ...onePage((await listParties(placeId)).map(partyItem)), totalKey: "browse.count_parties" as const };
}

// ---- Topics and their promises

/** Topic codes with their promises over these manifestos, by name. */
export function topicCounts(manifestos: Pick<ManifestoDetailApi, "topics">[]) {
  const topics = new Map<string, { code: string; label: Localized; count: number }>();
  for (const { code, label, count } of manifestos.flatMap((m) => m.topics)) {
    const seen = topics.get(code);
    topics.set(code, { code, label: seen?.label ?? topicLabel({ code, label }) ?? same(code), count: (seen?.count ?? 0) + count });
  }
  return [...topics.values()].sort((a, b) => a.label.en.localeCompare(b.label.en, "en"));
}

/** A promise has no page of its own outside a person's, so its row opens the source record it is quoted from. */
function promiseItem(promise: PromiseApi, manifesto: ManifestoDetailApi): BrowseRow {
  const year = manifesto.election?.year;
  return {
    link: {
      id: promise.id,
      icon: "doc",
      title: localizeFact(promise.text, liveCopy.notAddedYet),
      awaiting: awaitsCheck(promise.text),
      caption: joinParts([localize(manifesto.issuer.name), year ? same(String(year)) : msg("browse.no_year"), statusLabel(promise.status)]),
      href: promise.text ? routes.record(promise.text.source) : routes.browse({ category: "topics" }),
    },
  };
}

async function topics(query: BrowseQuery) {
  const [list, allParties] = await Promise.all([listManifestos(undefined), listParties()]);
  const manifestos = (await Promise.all(list.map((m) => getManifesto(m.id)))).filter((m) => m !== null);
  const party = filter("party", query, allParties.filter((p) => manifestos.some((m) => m.issuer.id === p.id)).map(partyOption));
  const electionYears = [...new Set(manifestos.flatMap((m) => m.election?.year ?? []))].sort((a, b) => b - a);
  const year = filter("year", query, electionYears.map((y) => ({ value: String(y), label: same(String(y)) })));
  const topic = filter("topic", query, topicCounts(manifestos).map(({ code, label }) => ({ value: code, label })));
  const filters = [topic, party, year];

  const issuer = allParties.find((p) => p.slug === party.value)?.id;
  const chosen = manifestos
    .filter((m) => (!issuer || m.issuer.id === issuer) && (!year.value || String(m.election?.year) === year.value))
    .sort((a, b) => (b.election?.year ?? 0) - (a.election?.year ?? 0));

  if (!topic.value) {
    const rows = topicCounts(chosen).map(({ code, label, count }): BrowseRow => ({
      link: {
        id: code,
        icon: "doc",
        title: label,
        caption: msg("browse.count_promises", { count: formatCount(count) }),
        href: routes.browse({ category: "topics", topic: code, party: party.value, year: year.value }),
      },
    }));
    return { filters, ...onePage(rows), totalKey: "browse.count_topics" as const };
  }

  // shortcut: reads a topic's promises whole (at most 310 today), as the API pages one manifesto at a time; page per manifesto if topics reach thousands.
  const rows = (
    await Promise.all(chosen.map(async (m) => (await listTopicPromises(m.id, topic.value)).map((promise) => promiseItem(promise, m))))
  ).flat();
  const page = readPage(query);
  return {
    filters,
    rows: rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    ...paged(rows.length, page),
    totalKey: "browse.count_promises" as const,
  };
}

// ---- Departments and public money (works)

async function departments() {
  const rows = (await listDepartments()).map((d): BrowseRow => ({
    link: {
      id: d.id,
      icon: "building",
      title: localize(d.name),
      caption: msg("browse.count_money", { count: formatCount(d.works) }),
      href: routes.browse({ category: "money", department: d.id }),
    },
  }));
  return { filters: [], ...onePage(rows), totalKey: "browse.count_departments" as const };
}

/** A work's status, money, year and fund; a value the API does not have is said to be missing, never shown as zero. */
export function workItem(work: Work): BrowseRow {
  const { sanctioned_paise: paise, financial_year_start: year } = work;
  const sanctioned = mapLocalized((lang) => t(lang, "records.project.sanctioned"));
  return {
    link: {
      id: work.id,
      icon: "building",
      title: localizeFact(work.title, liveCopy.notAddedYet),
      awaiting: awaitsCheck(work.title),
      caption: joinParts([
        statusLabel(work.status),
        liveCopy.memberOf(sanctioned, paise === null ? liveCopy.notAddedYet : mapLocalized((lang) => formatPaise(paise, lang))),
        year ? same(financialYear(year)) : msg("browse.no_year"),
        ...(work.fund ? [localize(work.fund.name)] : []),
      ]),
      href: routes.project(work.id),
    },
    source: work.title?.source,
  };
}

async function money(query: BrowseQuery) {
  const [{ place, placeId }, offices, yearOptions] = await Promise.all([placeFilter(query), listDepartments(), years(financialYear)]);
  const department = filter("department", query, offices.map((d) => ({ value: d.id, label: localize(d.name) })));
  const year = filter("year", query, yearOptions);
  const page = readPage(query);
  const { data, meta } = await getWorksPage(placeId, department.value, year.value, PAGE_SIZE, (page - 1) * PAGE_SIZE);
  const totals = meta.totals as { sanctioned_paise?: number | null } | undefined;
  return {
    filters: [place, department, year],
    rows: data.map(workItem),
    ...paged(meta.total ?? data.length, page),
    totalKey: "browse.count_money" as const,
    sanctionedPaise: totals?.sanctioned_paise,
  };
}

const LOADERS = { people, parties, topics, departments, money };

/** One page of one category, from the address's query. Throws ApiError when the API fails. */
export async function loadBrowsePage(query: BrowseQuery): Promise<BrowsePage> {
  const category = readCategory(query);
  return { category, ...(await LOADERS[category](query)) };
}

/** The address of `page` of the same list: the category and the filters that are set. */
export function browseHref({ category, filters }: Pick<BrowsePage, "category" | "filters">, page = 1): string {
  return routes.browse({ category, ...Object.fromEntries(filters.map((f) => [f.name, f.value])), page: page > 1 ? String(page) : undefined });
}
