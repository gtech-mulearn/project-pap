import type { AsyncLocalStorage } from "node:async_hooks";

/**
 * What Cloudflare may keep in front of the site (#227; `cache` in wrangler.jsonc, run by worker.mjs). Only public HTML
 * pages that loaded all their data: everything else is marked no-store, as Cloudflare also keeps answers without a
 * Cache-Control header, for up to two hours.
 */

type PageLoad = { apiFailed: boolean };
/** On globalThis, because worker.mjs and the Next server are two bundles with their own copy of this module. */
type Shared = typeof globalThis & { papPageLoad?: AsyncLocalStorage<PageLoad> };

/** Called by the API client when a request fails: the page being rendered must not be kept. Does nothing outside worker.mjs. */
export function noteApiFailure(): void {
  const load = (globalThis as Shared).papPageLoad?.getStore();
  if (load) load.apiFailed = true;
}

/** Fresh for a minute, like the API's own answers; then an older copy while a new one is made, or for a day while the site fails. */
const KEEP = "public, max-age=60, stale-while-revalidate=300, stale-if-error=86400";
/** Read by Cloudflare only, and before Cache-Control. */
const CDN_HEADER = "Cloudflare-CDN-Cache-Control";

/** A page opened by its address: not /api, /admin, a file, or the data Next fetches for a click inside the site. */
function isPageRequest(request: Request): boolean {
  const { pathname, searchParams } = new URL(request.url);
  return request.method === "GET" && !/^\/(api|admin|_next|cdn-cgi)(\/|$)|\./.test(pathname) && !request.headers.has("rsc") && !searchParams.has("_rsc");
}

function withHeaders(response: Response, headers: Record<string, string>, init: { status?: number; body?: string } = {}): Response {
  const result = new Response(init.body ?? response.body, { status: init.status ?? response.status, statusText: init.status ? undefined : response.statusText, headers: response.headers });
  for (const [name, value] of Object.entries(headers)) result.headers.set(name, value);
  return result;
}

/** Answers a request with `render` (the site), and says whether Cloudflare may keep the answer. */
export async function servePage(request: Request, loads: AsyncLocalStorage<PageLoad>, render: (request: Request) => Promise<Response>): Promise<Response> {
  if (!isPageRequest(request)) return withHeaders(await render(request), { [CDN_HEADER]: "no-store" });

  (globalThis as Shared).papPageLoad = loads;
  const load: PageLoad = { apiFailed: false };
  // One copy serves everyone, so it is made as for a search engine: canonical and hreflang links in <head> (#50), and
  // every check of the middleware, which skips some for a page loaded ahead.
  const headers = new Headers(request.headers);
  headers.set("user-agent", "Googlebot");
  headers.set("sec-fetch-dest", "document");

  return loads.run(load, async () => {
    const response = await render(new Request(request, { headers }));
    const isHtml = response.headers.get("content-type")?.includes("text/html");
    // The test address asks search engines to stay away; the real site's readers share its cache.
    const otherHost = !!process.env.PAP_SITE_URL && response.headers.has("x-robots-tag");
    if (response.status !== 200 || !isHtml || otherHost || response.headers.has("set-cookie")) {
      return withHeaders(response, { [CDN_HEADER]: "no-store" });
    }
    // Whether it loaded is known only at its end.
    const body = await response.text();
    // The error view, or an error React left for the browser to show. As a 503, Cloudflare serves its last good copy instead.
    if (/ data-load-error=/.test(body) || /(data-dgst="|\$RX\("[^"]*",")(?!BAILOUT|NEXT_)/.test(body)) {
      return withHeaders(response, { [CDN_HEADER]: "no-store" }, { body, status: 503 });
    }
    // The page itself found no such record, after the middleware gave up on a slow API: its 200 was already streaming (#236).
    if (/(data-dgst="|\$RX\("[^"]*",")NEXT_HTTP_ERROR_FALLBACK;404/.test(body)) return withHeaders(response, { [CDN_HEADER]: "no-store" }, { body, status: 404 });
    // Parts are missing, or it is a redirect (NEXT_…) sent as a 200.
    if (load.apiFailed || /(data-dgst="|\$RX\("[^"]*",")NEXT_/.test(body)) return withHeaders(response, { [CDN_HEADER]: "no-store" }, { body });
    return withHeaders(response, { [CDN_HEADER]: KEEP, "Cache-Control": "public, max-age=0" }, { body });
  });
}
