/**
 * App routes. Figma prototype links are named "go:NN" after the screen they
 * open (e.g. go:03 → 03 Browse by place). Screens other than 01 Home are not
 * built yet, so these routes currently 404.
 */
export const routes = {
  home: "/", // 01 Home
  search: "/search", // 02 Search results
  browse: "/browse", // 03 Browse by place
  place: (slug: string) => `/places/${slug}`, // 04 Assembly / Lok Sabha constituency
  placeFunds: (slug: string) => `/places/${slug}/funds`, // 19 Local body funds and debt
  ward: (slug: string) => `/wards/${slug}`, // 07 Ward
  person: (slug: string) => `/people/${slug}`, // 08 MLA, 11 Chairperson, …
  manifesto: (person: string) => `/people/${person}/manifesto`, // 14 Manifesto
  promise: (person: string, slug: string) => `/people/${person}/manifesto/${slug}`, // 15 Promise
  record: (id: string) => `/records/${id}`, // 20 Source record
  project: (slug: string) => `/projects/${slug}`, // 17 Project
  projectsIn: (place: string) => `/projects?place=${encodeURIComponent(place)}`, // 16 Projects list for a place
  about: "/about", // 21 About
} as const;

export function searchHref(query: string) {
  return `${routes.search}?q=${encodeURIComponent(query)}`;
}
