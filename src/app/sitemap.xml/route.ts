import { siteUrl } from "@/lib/alternates";
import { SITEMAP_PARTS, sitemapPath } from "@/lib/sitemap-parts";

/** Reads PAP_SITE_URL when asked, not when built. */
export const dynamic = "force-dynamic";

/** The sitemap index: names the parts and asks the API nothing, so it always answers (#231). */
export function GET() {
  const parts = SITEMAP_PARTS.map((part) => `<sitemap><loc>${siteUrl(sitemapPath(part))}</loc></sitemap>`);
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${parts.join("\n")}
</sitemapindex>
`,
    { headers: { "Content-Type": "application/xml" } },
  );
}
