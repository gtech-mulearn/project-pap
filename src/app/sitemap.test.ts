import { afterEach, expect, it, vi } from "vitest";

const ward = (person: { id: string; slug: string }, level = "ward_member", role = "councillor") => ({ level, role, is_current: true, person });
const lists: Record<string, unknown[]> = {
  assembly_constituency: [{ type: "assembly_constituency", slug: "ernakulam" }],
  lok_sabha_constituency: [{ type: "lok_sabha_constituency", slug: "ernakulam" }],
  local_body: [{ type: "local_body", id: "gp:1", slug: "alangad-grama-panchayat" }],
  ward: [2020, 2025].map((year) => ({ type: "ward", id: `gp:1/delimitation:${year}/ward:9`, number: 9, slug: "ward-9", local_body: { id: "gp:1" } })),
  mla: [],
  mp: [ward({ id: "pap-person:1", slug: "hibi-eden" }, "mp", "mp")],
  local_body_head: [ward({ id: "pap-person:2", slug: "viji-jolly" }, "local_body_head", "president")],
  ward_member: [ward({ id: "pap-person:2", slug: "viji-jolly" }), ward({ id: "pap-person:3", slug: "seena" }), ward({ id: "pap-person:4", slug: "seena" })],
};
vi.mock("@/lib/api/services", () => ({
  listPlaces: async (type: string) => lists[type],
  listPeople: async (level: string) => lists[level],
  listParties: async () => [{ slug: "inc" }],
}));
const { default: sitemap } = await import("./sitemap");
const { default: robots } = await import("./robots");

afterEach(() => vi.unstubAllEnvs());

it("lists each page once at the site's own address, with its Malayalam one", async () => {
  vi.stubEnv("PAP_SITE_URL", "https://pap.example");
  const entries = await sitemap();
  const paths = entries.map(({ url }) => url.replace("https://pap.example", ""));
  expect(paths.filter((path) => !path.startsWith("/district/"))).toEqual([
    "/", "/about", "/browse", "/data", "/changes", "/contributors", "/results",
    "/place/ernakulam", "/place/ernakulam-lok-sabha", "/place/alangad-grama-panchayat",
    "/ward/alangad-grama-panchayat-2020-ward-9", "/ward/alangad-grama-panchayat-2025-ward-9", "/party/inc",
    "/mp/hibi-eden", "/president/viji-jolly", "/councillor/pap-person:3", "/councillor/pap-person:4",
  ]);
  expect(new Set(paths).size).toBe(paths.length);
  expect(entries.at(-1)!.alternates!.languages!.ml).toBe("https://pap.example/ml/councillor/pap-person:4");
});

it("robots.txt names the sitemap and lets crawlers see each page's noindex", () => {
  vi.stubEnv("PAP_SITE_URL", "https://pap.example");
  expect(robots()).toEqual({ rules: { userAgent: "*", allow: "/" }, sitemap: "https://pap.example/sitemap.xml" });
});
