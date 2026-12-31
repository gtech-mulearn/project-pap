import { getRewrittenUrl, unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import nextConfig from "../../next.config";
import { SITEMAP_PARTS, sitemapPath } from "./sitemap-parts";

const ward = (person: { id: string; slug: string }, level = "ward_member", role = "councillor") => ({ level, role, is_current: true, person });
const lists: Record<string, unknown[]> = {
  assembly_constituency: [{ type: "assembly_constituency", slug: "ernakulam", name: { source: "aaaaaaaaaaaa", languages: { ml: { source: "bbbbbbbbbbbb" } } } }],
  lok_sabha_constituency: [{ type: "lok_sabha_constituency", slug: "ernakulam", name: { source: "aaaaaaaaaaaa" } }],
  local_body: [{ type: "local_body", id: "gp:1", slug: "alangad-grama-panchayat" }],
  ward: [2020, 2025].map((year) => ({ type: "ward", id: `gp:1/delimitation:${year}/ward:9`, number: 9, slug: "ward-9", local_body: { id: "gp:1" } })),
  mla: [],
  mp: [ward({ id: "pap-person:1", slug: "hibi-eden" }, "mp", "mp")],
  local_body_head: [ward({ id: "pap-person:2", slug: "viji-jolly" }, "local_body_head", "president")],
  ward_member: [ward({ id: "pap-person:2", slug: "viji-jolly" }), ward({ id: "pap-person:3", slug: "seena" }), ward({ id: "pap-person:4", slug: "seena" })],
};
const listAllWorks = vi.fn(async () => [{ id: "pap-work:kl/mplads/1", title: { source: "cccccccccccc" } }]);
vi.mock("@/lib/api/services", () => ({
  listPlaces: async (type: string) => lists[type],
  listPeople: async (level: string) => lists[level],
  listParties: async () => [{ slug: "inc" }],
  listContests: async () => [{ id: "pap-contest:eci#ac:77", electors: { source: null } }],
  listManifestos: async () => [{ source: { id: "dddddddddddd" } }],
  listPromises: async () => [{ id: "pap-promise:eci/2019#inc@en#1" }],
  listAllWorks,
}));
const cloudflare = vi.fn();
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: cloudflare }));
const { GET: index } = await import("@/app/sitemap.xml/route");
const { GET } = await import("@/app/sitemap/[part]/route");
const { default: robots } = await import("@/app/robots");

const open = (part: string) => GET(new Request("https://pap.example"), { params: Promise.resolve({ part }) });
const paths = async (part: string) => [...(await (await open(part)).text()).matchAll(/<loc>https:\/\/pap\.example([^<]*)<\/loc>/g)].map(([, path]) => path);
/** A KV namespace holding `copies`, by part. */
function kv(copies: Record<string, string> = {}, rebuild?: boolean) {
  const saved = new Map(Object.entries(copies).map(([part, body]) => [`https://pap.example/sitemap-${part}.xml`, body]));
  const SITEMAPS = { get: async (key: string) => saved.get(key) ?? null, put: async (key: string, body: string) => void saved.set(key, body) };
  cloudflare.mockReturnValue({ env: { SITEMAPS, SITEMAP_REBUILD: rebuild } });
  return saved;
}

beforeEach(() => {
  vi.stubEnv("PAP_SITE_URL", "https://pap.example");
  vi.spyOn(console, "error").mockImplementation(() => {});
  cloudflare.mockImplementation(() => { throw new Error("not on Cloudflare"); });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it("the index names every part, and robots.txt the index", async () => {
  const body = await index().text();
  expect(body.match(/<loc>[^<]*/g)).toEqual(["places", "people", "projects", "promises", "sources"].map((part) => `<loc>https://pap.example/sitemap-${part}.xml`));
  expect(robots()).toEqual({ rules: { userAgent: "*", allow: "/" }, sitemap: "https://pap.example/sitemap.xml" });
});

it("each part's address is at the site root, where it may list every page, and leads to its route", async () => {
  for (const part of SITEMAP_PARTS) {
    expect(sitemapPath(part)).toMatch(/^\/[^/]+$/);
    const response = await unstable_getResponseFromNextConfig({ url: `https://pap.example${sitemapPath(part)}`, nextConfig });
    expect(getRewrittenUrl(response)).toBe(`https://pap.example/sitemap/${part}.xml`);
  }
});

it("lists each page once, in the part it belongs to", async () => {
  expect((await paths("places.xml")).filter((path) => !path.startsWith("/district/"))).toEqual([
    "/", "/about", "/browse", "/data", "/changes", "/contributors", "/results",
    "/place/ernakulam", "/place/ernakulam-lok-sabha", "/place/alangad-grama-panchayat", "/places/alangad-grama-panchayat/funds",
    "/ward/alangad-grama-panchayat-2020-ward-9", "/ward/alangad-grama-panchayat-2025-ward-9", "/party/inc", "/results/pap-contest%3Aeci%23ac%3A77",
  ]);
  expect(await paths("people.xml")).toEqual(["/mp/hibi-eden", "/president/viji-jolly", "/councillor/pap-person:3", "/councillor/pap-person:4"]);
  expect(await paths("projects.xml")).toEqual(["/projects/pap-work%3Akl%2Fmplads%2F1"]);
  expect(await paths("promises.xml")).toEqual(["/promise/pap-promise%3Aeci%2F2019%23inc%40en%231"]);
  expect(await paths("sources.xml")).toEqual(["aaaaaaaaaaaa", "bbbbbbbbbbbb", "dddddddddddd", "cccccccccccc"].map((hash) => `/source/${hash}`));
});

it("gives each page its Malayalam address", async () => {
  expect(await (await open("people.xml")).text()).toContain('hreflang="ml" href="https://pap.example/ml/mp/hibi-eden"');
});

it("serves the stored copy without asking the API, and stores the first one", async () => {
  const saved = kv();
  const first = await (await open("projects.xml")).text();
  expect([...saved.values()]).toEqual([first]);
  listAllWorks.mockClear();
  expect(await (await open("projects.xml")).text()).toBe(first);
  expect(listAllWorks).not.toHaveBeenCalled();
});

it("a rebuild replaces the copy; a failed one keeps it", async () => {
  const saved = kv({ projects: "old" }, true);
  listAllWorks.mockRejectedValueOnce(new Error("network"));
  expect((await open("projects.xml")).status).toBe(503);
  expect([...saved.values()]).toEqual(["old"]);
  expect((await open("projects.xml")).status).toBe(200);
  expect([...saved.values()][0]).toContain("/projects/pap-work");
});

it("a copy that cannot be saved fails a rebuild, but not a visit", async () => {
  const SITEMAPS = { get: async () => null, put: async () => { throw new Error("KV write failed"); } };
  cloudflare.mockReturnValue({ env: { SITEMAPS } });
  expect((await open("projects.xml")).status).toBe(200);
  cloudflare.mockReturnValue({ env: { SITEMAPS, SITEMAP_REBUILD: true } });
  await expect(open("projects.xml")).rejects.toThrow("KV write failed");
});

it("without a copy and without the API: 503 and try later, never a short list", async () => {
  listAllWorks.mockRejectedValueOnce(new Error("network"));
  const response = await open("sources.xml");
  expect([response.status, response.headers.get("retry-after")]).toEqual([503, "600"]);
});

it("an unknown part is a 404", async () => {
  expect((await open("other.xml")).status).toBe(404);
  expect((await open("places")).status).toBe(404);
});
