/**
 * App routes: the only place URLs are built; pages and adapters always link through these helpers. Paths are
 * language-free (localePath adds /ml). The old addresses (/places/[slug], /wards/[slug], /projects?place=…) have no
 * helper: the middleware redirects them.
 *
 * A sitting MLA's or MP's pages live under /mla/[slug] and /mp/[slug] (`office`), a local body head's under /mayor,
 * /chairperson or /president/[slug], and a ward member's under /councillor or /member/[slug]. Anyone else with an
 * API ID (a former representative, a candidate) is at /candidate/[API ID].
 */

/** The heads of local bodies, by the API's role name: a corporation's mayor, a municipality's chairperson, a panchayat's president. */
export type LocalHead = "mayor" | "chairperson" | "president";

/** Ward members, by the API's role name: a councillor (corporation, municipality) or a panchayat's ward member. */
export type WardOffice = "councillor" | "member";

/**
 * The offices with their own v6 person pages: /mla/[slug], /mp/[slug], /mayor, /chairperson, /president/[slug], and
 * /councillor, /member/[slug].
 */
export type Office = "mla" | "mp" | LocalHead | WardOffice;

/** A v6 person page's tab, as its path after the person ("" is the overview). */
export type PersonTabPath = "" | "/position" | "/manifesto" | "/projects" | "/funds" | "/sources" | "/questions";

/** `path` with the defined values of `query` added as a query string (URLSearchParams; keeps a query `path` has). */
export function withQuery(path: string, query?: Record<string, string | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) if (value) params.set(key, value);
  const qs = params.toString();
  if (!qs) return path;
  return `${path}${path.includes("?") ? "&" : "?"}${qs}`;
}

export const routes = {
  home: "/", // 01 Home
  search: "/search", // 02 Search results
  browse: (q?: Record<string, string | undefined>) => withQuery("/browse", q), // Browse and compare records (?category= and its filters, #137)
  projects: (q?: Record<string, string | undefined>) => routes.browse({ category: "money", ...q }), // The list of works: Browse's "Public money" (/projects redirects here, #123)
  changes: (q?: Record<string, string | undefined>) => withQuery("/changes", q), // What changed: the change log, or one record's (?id=, #114)
  contributions: (q?: Record<string, string | undefined>) => withQuery("/contributors", q), // What was done: each fact collected, corrected or checked, without names (?action=, ?after=, #139)
  results: (q?: Record<string, string | undefined>) => withQuery("/results", q), // Election results: every seat's contest (?election=, ?place=, #115)
  result: (contest: string) => `/results/${encodeURIComponent(contest)}`, // One seat's result, with every candidate
  data: "/data", // Open data: how to use the public API (#138)
  place: (slug: string) => `/place/${slug}`, // Assembly or Lok Sabha constituency, municipality, corporation, panchayat
  placeFunds: (slug: string) => `/places/${slug}/funds`, // 20 Local body funds and debt (still under /places/)
  ward: (slug: string) => `/ward/${slug}`, // Ward
  office: (office: Office, slug: string, tab: PersonTabPath = "") => `/${office}/${slug}${tab}`, // v6 13 MLA, 14 MP and their tabs; 15 local body heads and ward members (no tabs)
  person: (slug: string) => `/candidate/${slug}`, // Anyone with an API ID and no office page
  personDeclaration: (slug: string) => `/candidate/${slug}/declaration`, // 13 Full declaration
  manifesto: (person: string) => `/candidate/${person}/manifesto`, // 14 Manifesto
  // API IDs hold "/" and "#" (pap-promise:eci/…#…@en#1, pap-work:kl/mplads/…): encoded, or the path breaks at them.
  promise: (person: string, slug: string) => `/candidate/${person}/manifesto/${encodeURIComponent(slug)}`, // 15 Promise
  promiseById: (id: string) => `/promise/${encodeURIComponent(id)}`, // The same page without a person: a party's or front's promise (#136)
  party: (slug: string) => `/party/${slug}`, // Party or front page (same template for every party, rule 9)
  record: (id: string) => `/source/${id}`, // 20 Source record (Developer guide: /source/:id; id is URL-safe, see data/records.ts)
  project: (slug: string) => `/projects/${encodeURIComponent(slug)}`, // 17 Project
} as const;

export function searchHref(query: string) {
  return withQuery(routes.search, { q: query });
}

/** The staff console's pages (/admin). Record IDs hold ":" and "/": withQuery encodes them. */
export const consoleRoutes = {
  record: (id: string, q?: { tab?: string; edit?: string }) => withQuery("/admin/record", { id, ...q }),
  person: (id: string) => withQuery("/admin/people", { id }),
  list: (kind: string) => withQuery("/admin", { kind }),
  queue: (kind: string) => withQuery("/admin/queue", { kind }),
  create: (kind: string) => withQuery("/admin/new", { kind }),
  merge: (keep: string) => withQuery("/admin/merges", { keep }),
  mapShapes: "/admin/map-shapes",
  mapUpload: (id: string) => withQuery("/admin/map-shapes", { id }),
  mapSettings: "/admin/map-settings",
  liveImport: "/admin/live-import",
} as const;
