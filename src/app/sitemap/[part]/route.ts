import { getCloudflareContext } from "@opennextjs/cloudflare";
import { siteUrl } from "@/lib/alternates";
import { buildSitemapPart } from "@/lib/sitemap";
import { SITEMAP_PARTS, sitemapPath } from "@/lib/sitemap-parts";

export const dynamic = "force-dynamic";

/** The bindings of wrangler.jsonc this route uses. SITEMAP_REBUILD is set by worker.mjs only, never by a visitor. */
type Bindings = {
  SITEMAPS?: { get(key: string): Promise<string | null>; put(key: string, value: string): Promise<void> };
  SITEMAP_REBUILD?: boolean;
};

/** Empty outside Cloudflare (Docker, next dev): each request then builds its part. */
function bindings(): Bindings {
  try {
    return getCloudflareContext().env as Bindings;
  } catch {
    return {};
  }
}

const xml = (body: string) => new Response(body, { headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" } });

/**
 * /sitemap-<part>.xml (a rewrite in next.config.ts), from the copy in Cloudflare KV (#231). worker.mjs makes a new copy every few hours; when that fails,
 * the old one stays. A visit builds the part only while there is no copy yet.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ part: string }> }) {
  const file = (await params).part;
  const part = SITEMAP_PARTS.find((name) => file === `${name}.xml`);
  if (!part) return new Response("Not found", { status: 404 });

  const { SITEMAPS: store, SITEMAP_REBUILD: rebuild } = bindings();
  const key = siteUrl(sitemapPath(part)); // the site's address is in every line, so a new address needs a new copy
  const stored = rebuild ? null : await store?.get(key).catch((err) => console.error("Sitemap copy not read:", err));
  if (stored) return xml(stored);

  let body: string;
  try {
    body = await buildSitemapPart(part);
  } catch (err) {
    console.error(`Sitemap part ${part} not built:`, err);
    return new Response("The sitemap is not available right now.", { status: 503, headers: { "Retry-After": "600", "Cache-Control": "no-store" } });
  }
  await store?.put(key, body).catch((err) => {
    if (rebuild) throw err; // worker.mjs then reports a failed run
    console.error("Sitemap copy not saved:", err);
  });
  return xml(body);
}
