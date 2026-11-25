/**
 * App routes — the only place URLs are built; pages and data always link through these helpers.
 * Figma prototype links are named "go:NN" after the screen they open (e.g. go:03 → 03 Browse by place).
 * Screens that are not built yet still get a helper, so their links already point at the final URL (404 until built).
 *
 * Candidate pages (people: MLA, MP, mayor, chairperson, councillor, president) all live under /candidate/[slug],
 * with the person's short slug ("mla", "mp", "mayor", …). Everything about one person hangs off that URL
 * (declaration, manifesto, promises, questions, funds). This replaced the earlier /people/[slug] routes and
 * "-sample" slugs (e.g. /people/mla-sample → /candidate/mla). See PROJECT_PROGRESS.md › Routes.
 */
/** Filter of 22 Niyamasabha questions (the "All" tab has no status). */
export type QuestionStatus = "answered" | "awaiting";

/** Financial year of the money pages (18, 19, 24). No ?year= means the newest year with data. */
export type FundYear = "2024-25" | "2025-26" | "2026-27";

export const routes = {
  home: "/", // 01 Home
  search: "/search", // 02 Search results
  browse: "/browse", // 03 Browse by place
  place: (slug: string) => `/places/${slug}`, // 04 Assembly / Lok Sabha constituency
  placeFunds: (slug: string, year?: FundYear) =>
    year ? `/places/${slug}/funds?year=${year}` : `/places/${slug}/funds`, // 19 Local body funds and debt (?year= picks the tab)
  ward: (slug: string) => `/wards/${slug}`, // 07 Ward
  // Candidate pages (C – Candidate profiles, D – Manifestos, F – Funds): /candidate/[slug]/…
  person: (slug: string) => `/candidate/${slug}`, // 08 MLA, 09 MP, 10 Mayor, 11 Chairperson, 12 Ward councillor
  personDeclaration: (slug: string) => `/candidate/${slug}/declaration`, // 13 Full declaration
  personQuestions: (slug: string, status?: QuestionStatus) =>
    status ? `/candidate/${slug}/questions?status=${status}` : `/candidate/${slug}/questions`, // 22 Niyamasabha questions (?status= filters)
  manifesto: (person: string) => `/candidate/${person}/manifesto`, // 14 Manifesto
  promise: (person: string, slug: string) => `/candidate/${person}/manifesto/${slug}`, // 15 Promise
  personFunds: (slug: string, year?: FundYear) =>
    year ? `/candidate/${slug}/funds?year=${year}` : `/candidate/${slug}/funds`, // 18 MLA funds, 24 MP fund (?year= picks the tab)
  record: (id: string) => `/source/${id}`, // 20 Source record (Developer guide: /source/:id; id is URL-safe, see data/records.ts)
  project: (slug: string) => `/projects/${slug}`, // 17 Project
  projectsIn: (place: string) => `/projects?place=${encodeURIComponent(place)}`, // 16 Projects list for a place
  about: "/about", // 21 About
} as const;

export function searchHref(query: string) {
  return `${routes.search}?q=${encodeURIComponent(query)}`;
}
