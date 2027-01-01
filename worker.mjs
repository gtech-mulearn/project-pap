// The Cloudflare Worker (`main` in wrangler.jsonc): the site as OpenNext builds it, behind the rules of src/lib/page-cache.ts.
import { AsyncLocalStorage } from "node:async_hooks";
import site from "./.open-next/worker.js";
import { servePage } from "./src/lib/page-cache";
import { SITEMAP_PARTS, sitemapPath } from "./src/lib/sitemap-parts";

const loads = new AsyncLocalStorage();

const worker = {
  fetch: (request, env, ctx) => servePage(request, loads, (pageRequest) => site.fetch(pageRequest, env, ctx)),
  // `triggers` in wrangler.jsonc, every hour: a new copy of one part of the sitemap, so each is made every 5 hours (#231).
  async scheduled({ scheduledTime }, env, ctx) {
    const part = SITEMAP_PARTS[Math.floor(scheduledTime / 3_600_000) % SITEMAP_PARTS.length];
    const response = await site.fetch(new Request(`https://sitemap.internal${sitemapPath(part)}`), { ...env, SITEMAP_REBUILD: true }, ctx);
    await response.text();
    if (!response.ok) throw new Error(`Sitemap part ${part} not rebuilt: ${response.status}`); // shown as a failed run
  },
};

export default worker;
