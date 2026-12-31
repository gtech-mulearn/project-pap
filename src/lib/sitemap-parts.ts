/** The sitemap's parts, each at /sitemap-<part>.xml. No imports: worker.mjs reads this too, outside Next. */
export const SITEMAP_PARTS = ["places", "people", "projects", "promises", "sources"] as const;
export type SitemapPart = (typeof SITEMAP_PARTS)[number];

/** At the site root: a sitemap covers only the folder it is in. Search engines read at most 50,000 addresses in one file. */
export const sitemapPath = (part: SitemapPart) => `/sitemap-${part}.xml`;
