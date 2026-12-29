/**
 * App routes — the only place URLs are built; pages and data always link through these helpers.
 * Figma prototype links are named "go:NN" after the screen they open (e.g. go:03 → 03 Browse by place).
 * Screens that are not built yet still get a helper, so their links already point at the final URL (404 until built).
 *
 * Candidate pages (people: MLA, MP, mayor, chairperson, councillor, president) all live under /candidate/[slug],
 * with the person's short slug ("mla", "mp", "mayor", …). Everything about one person hangs off that URL
 * (declaration, manifesto, promises, questions, funds). This replaced the earlier /people/[slug] routes and
 * "-sample" slugs (e.g. /people/mla-sample → /candidate/mla). See PROJECT_PROGRESS.md › Routes.
 * The v6 pages of a sitting MLA or MP live under /mla/[slug] and /mp/[slug] (`office`), and a local body head's under
 * /mayor, /chairperson or /president/[slug], and a ward member's under /councillor or /member/[slug]; the old
 * /candidate/ addresses of those pages redirect there.
 */
import type { ElectionKey } from "@/lib/elections";

/** Filter of 22 Niyamasabha questions (the "All" tab has no status). */
export type QuestionStatus = "answered" | "awaiting";

/** Financial year of the money pages (18, 19, 24). No ?year= means the newest year with data. */
export type FundYear = "2024-25" | "2025-26" | "2026-27";

/** The election filter in a URL (keys from lib/elections.ts); `election` undefined (= "Now") adds no query. */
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

export type ElectionParam = { election?: ElectionKey };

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
  place: (slug: string, q?: ElectionParam) => withQuery(`/places/${slug}`, q), // 04 Assembly / Lok Sabha constituency (?election= on Lok Sabha pages)
  placeFunds: (slug: string, year?: FundYear) =>
    year ? `/places/${slug}/funds?year=${year}` : `/places/${slug}/funds`, // 19 Local body funds and debt (?year= picks the tab)
  ward: (slug: string) => `/wards/${slug}`, // 07 Ward
  office: (office: Office, slug: string, tab: PersonTabPath = "") => `/${office}/${slug}${tab}`, // v6 13 MLA, 14 MP and their tabs; 15 local body heads and ward members (no tabs)
  // Candidate pages (C – Candidate profiles, D – Manifestos, F – Funds): /candidate/[slug]/…
  person: (slug: string) => `/candidate/${slug}`, // 08 MLA, 09 MP, 10 Mayor, 11 Chairperson, 12 Ward councillor
  personDeclaration: (slug: string) => `/candidate/${slug}/declaration`, // 13 Full declaration
  personQuestions: (slug: string, status?: QuestionStatus) =>
    status ? `/candidate/${slug}/questions?status=${status}` : `/candidate/${slug}/questions`, // 22 Niyamasabha questions (?status= filters)
  manifesto: (person: string) => `/candidate/${person}/manifesto`, // 14 Manifesto
  // API IDs hold "/" and "#" (pap-promise:eci/…#…@en#1, pap-work:kl/mplads/…): encoded, or the path breaks at them.
  promise: (person: string, slug: string) => `/candidate/${person}/manifesto/${encodeURIComponent(slug)}`, // 15 Promise
  promiseById: (id: string) => `/promise/${encodeURIComponent(id)}`, // The same page without a person: a party's or front's promise (#136)
  personFunds: (slug: string, year?: FundYear) =>
    year ? `/candidate/${slug}/funds?year=${year}` : `/candidate/${slug}/funds`, // 18 MLA funds, 24 MP fund (?year= picks the tab)
  party: (slug: string) => `/party/${slug}`, // Party or front page (same template for every party, rule 9)
  record: (id: string) => `/source/${id}`, // 20 Source record (Developer guide: /source/:id; id is URL-safe, see data/records.ts)
  project: (slug: string) => `/projects/${encodeURIComponent(slug)}`, // 17 Project
  projectsIn: (place: string) => `/projects?place=${encodeURIComponent(place)}`, // 16 Projects list for a place
  about: "/about", // 21 About
} as const;

export function searchHref(query: string) {
  return `${routes.search}?q=${encodeURIComponent(query)}`;
}
