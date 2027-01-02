import { AsyncLocalStorage } from "node:async_hooks";
import { afterEach, describe, expect, it, vi } from "vitest";
import { apiGet } from "@/lib/api/client";
import { servePage } from "./page-cache";

const html = (body = "<main>Page</main>", init: ResponseInit = {}) =>
  new Response(body, { ...init, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store", ...init.headers } });

async function serve(path: string, render: (request: Request) => Response | Promise<Response>, init?: RequestInit) {
  const response = await servePage(new Request(`https://pap.example${path}`, init), new AsyncLocalStorage(), async (request) => render(request));
  return { status: response.status, kept: response.headers.get("cloudflare-cdn-cache-control")!.startsWith("public, max-age=60"), response };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("what Cloudflare may keep (#227)", () => {
  it("keeps a public page, unchanged, and lets no browser hold on to it", async () => {
    const { kept, response } = await serve("/ml/mp/hibi-eden?x=1", () => html());
    expect(kept).toBe(true);
    expect(response.headers.get("cache-control")).toBe("public, max-age=0");
    expect(await response.text()).toBe("<main>Page</main>");
  });

  it.each(["/admin", "/admin/people", "/api/staff/people", "/api/health", "/sitemap.xml", "/_next/image?url=x", "/about?_rsc=abc"])("never keeps %s", async (path) => {
    expect((await serve(path, () => html())).kept).toBe(false);
  });

  it("never keeps an answer with no Cache-Control, a form's answer, or a click's data", async () => {
    expect((await serve("/api/search", () => new Response("{}"))).kept).toBe(false);
    expect((await serve("/about", () => html(), { method: "POST" })).kept).toBe(false);
    expect((await serve("/about", () => html(), { headers: { rsc: "1" } })).kept).toBe(false);
  });

  it("never keeps a redirect, a 404 or a page that sets a cookie", async () => {
    expect((await serve("/places/x", () => new Response(null, { status: 301, headers: { location: "/place/x" } }))).kept).toBe(false);
    expect(await serve("/x", () => html("", { status: 404 }))).toMatchObject({ status: 404, kept: false });
    expect((await serve("/about", () => html("", { headers: { "set-cookie": "a=b" } }))).kept).toBe(false);
  });

  it.each([
    ["the error view", '<main id="main" data-load-error="true">'],
    ["an error in a part", '<template data-dgst="123"></template>'],
    ["an error in a late part", '<script>$RX("B:0","123")</script>'],
  ])("answers 503 for %s, so that the last good copy is served", async (_, body) => {
    expect(await serve("/about", () => html(body))).toMatchObject({ status: 503, kept: false });
  });

  it("keeps a page with a part only the browser draws, and answers 404 for a late 'not found' (#236)", async () => {
    expect((await serve("/about", () => html('<template data-dgst="BAILOUT_TO_CLIENT_SIDE_RENDERING">'))).kept).toBe(true);
    expect(await serve("/about", () => html('<script>$RX("B:0","NEXT_HTTP_ERROR_FALLBACK;404")</script>'))).toMatchObject({ status: 404, kept: false });
    expect(await serve("/about", () => html('<script>$RX("B:0","NEXT_REDIRECT;replace;/x;307;")</script>'))).toMatchObject({ status: 200, kept: false });
  });

  it("does not keep a page whose API call failed, even when the page hides it; a 404 is an answer", async () => {
    const page = async () => (await apiGet("/works").catch(() => null), html());
    vi.stubGlobal("fetch", async () => new Response("Bad gateway", { status: 502 }));
    expect(await serve("/about", page)).toMatchObject({ status: 200, kept: false });
    vi.stubGlobal("fetch", async () => Response.json({ status: 404, has_error: true, data: null, error: { code: "not_found" } }, { status: 404 }));
    expect((await serve("/about", page)).kept).toBe(true);
  });

  it("does not keep the test address's noindex page once the real site has its own address", async () => {
    const noindex = () => html("", { headers: { "x-robots-tag": "noindex" } });
    expect((await serve("/about", noindex)).kept).toBe(true);
    vi.stubEnv("PAP_SITE_URL", "https://real.example");
    expect((await serve("/about", noindex)).kept).toBe(false);
    expect((await serve("/about", () => html())).kept).toBe(true);
  });

  it("makes the page as for a search engine, whoever asks first", async () => {
    let seen = new Headers();
    await serve("/about", (request) => ((seen = request.headers), html()), { headers: { "user-agent": "Firefox", "sec-fetch-dest": "empty" } });
    expect([seen.get("user-agent"), seen.get("sec-fetch-dest")]).toEqual(["Googlebot", "document"]);
  });
});
