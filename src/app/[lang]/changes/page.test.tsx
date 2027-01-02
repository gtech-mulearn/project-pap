import { AsyncLocalStorage } from "node:async_hooks";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { servePage } from "@/lib/page-cache";

vi.mock("next/navigation", () => ({ useRouter: () => ({}), notFound: vi.fn() }));
vi.mock("@/components/sections/places/PlaceFootnote", () => ({ PlaceFootnote: () => null })); // it reads the reader's session
const { default: ChangesPage } = await import("./page");

const PERSON = "pap-person:01a2a130-f79a-772f-bbe4-b27fbcda90f5";
const affidavitId = (n: number) => `pap-affidavit:eci/xx/${n}#ocd-division/country:in/state:kl/delimitation:2008/pc:1#${PERSON}@undated`;
const CAUTION = "A pending case is not a conviction";
const LEFT_OUT = "Some entries on this page are not shown";

/** The real API client on a made-up API: `busy` says which addresses answer 429. */
function api(n: number, busy: (path: string) => boolean) {
  const row = (id: string, type: string, field: string, new_value: unknown) => ({
    id, type, field, new_value, claim_id: `${id}-${field}`, old_value: null, reason: null, changed_at: "2026-12-31 04:25:17+00:00", source: null,
  });
  const affidavit = affidavitId(n);
  const answers: [start: string, data: unknown][] = [
    ["/changes", [row(`${affidavit}#case:a`, "affidavit_case", "sentence.en", "Fined"), row(affidavit, "affidavit", "declared_conviction_count", 1), row("pap-election:x", "election", "poll_on", "2024-04-26")]],
    ["/affidavits/", { id: affidavit, person: { id: PERSON, name: { en: "Test Person" } }, election: { name: { en: "Test Election" } }, cases: [{ id: `${affidavit}#case:a`, case_number: { value: "ST 1/2019" } }] }],
    ["/people/", { id: PERSON, name: { en: { value: "Test Person" } } }],
  ];
  vi.stubGlobal("fetch", async (url: string) => {
    const path = decodeURIComponent(url.replace("https://api.test", ""));
    if (busy(path)) return new Response("<!doctype html>Error 1015", { status: 429 });
    const data = answers.find(([start]) => path.startsWith(start))?.[1];
    return Response.json({ status: 200, has_error: false, as_of: "2026-12-31", data, meta: { total: 3 }, links: { next: "/api/v1/changes?after=c-20" } });
  });
}

/** Opens the page as the deployed site does, with the rules for what Cloudflare may keep. */
async function open(n: number) {
  const render = async () => {
    const page = await ChangesPage({ params: Promise.resolve({ lang: "en" }), searchParams: Promise.resolve({ after: String(n) }) });
    return new Response(renderToStaticMarkup(page), { headers: { "content-type": "text/html" } });
  };
  const response = await servePage(new Request(`https://site.test/changes?after=${n}`), new AsyncLocalStorage(), render);
  return { status: response.status, kept: response.headers.get("cloudflare-cdn-cache-control"), html: await response.text() };
}

beforeEach(() => {
  vi.stubEnv("PAP_API_BASE_URL", "https://api.test");
  vi.spyOn(console, "error").mockImplementation(() => {}); // the made-up answers are shorter than the schema
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("opens without the cases when the API answers 429 for an affidavit, and is not kept (#230)", async () => {
  api(1, (path) => path.startsWith("/affidavits/"));
  const { status, kept, html } = await open(1);
  expect(status).toBe(200);
  expect(html).toContain(LEFT_OUT);
  expect(html).not.toMatch(/Fined|ST 1\/2019/);
  // The other rows stay, a conviction count only with the caution; the way on too.
  expect(html).toContain("Polling date");
  expect(html.split("Convictions declared")).toHaveLength(2);
  expect(html.split(CAUTION)).toHaveLength(2);
  expect(html).toContain("after=c-20");
  expect(kept).toBe("no-store");
});

it("shows the case with its caution when every answer came, and may be kept for a minute", async () => {
  api(2, () => false);
  const { kept, html } = await open(2);
  expect(html).toContain("Case ST 1/2019 in the Test Election affidavit of Test Person");
  expect(html.split(CAUTION)).toHaveLength(3);
  expect(html).not.toContain(LEFT_OUT);
  expect(kept).toContain("max-age=60");
  // A later 429 is answered from the last good copy: still the whole entry, caution included.
  api(2, () => true);
  const later = (await open(2)).html;
  expect(later).toContain("affidavit of Test Person");
  expect(later.split(CAUTION)).toHaveLength(3);
});

it("says the log could not be loaded, and is not kept, when the API answers 429 for the log itself", async () => {
  api(3, () => true);
  const { status, kept, html } = await open(3);
  expect(html).toContain("data-load-error");
  expect([status, kept]).toEqual([503, "no-store"]); // Cloudflare then shows its last good copy
});
