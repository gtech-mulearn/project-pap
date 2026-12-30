import { afterEach, expect, it, vi } from "vitest";
import { GET } from "./route";

const SEAT = "ocd-division/country:in/state:kl/delimitation:2008/ac:78";

const get = (part: string, query: Record<string, string> = {}) =>
  GET(new Request(`https://site.example/api/map/${part}?${new URLSearchParams(query)}`), { params: Promise.resolve({ part }) });

function api(status: number, data: unknown, code?: string) {
  const body = { status, has_error: status >= 400, data, meta: {}, error: code ? { code, message: code, details: null } : null };
  const fetch = vi.fn<(url: string) => Promise<Response>>(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => vi.unstubAllGlobals());

it("passes the settings on, also while the map is off", async () => {
  api(200, { enabled: false, state: "kl", pin_search: false });
  const res = await get("config");
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ enabled: false });
});

it("reads the settings anew each time, so that switching the map off is seen at once", async () => {
  const fetch = api(200, { enabled: true });
  await get("config");
  expect(fetch).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ next: { revalidate: 0 } }));
});

it("asks the API for one level inside a place, and lets the browser keep that version", async () => {
  const fetch = api(200, { map_version: "ab12", features: [], missing: [], sources: [] });
  const res = await get("shapes", { level: "local_body", within: SEAT, v: "ab12" });
  expect(res.headers.get("Cache-Control")).toBe("public, max-age=3600");
  const asked = new URL(fetch.mock.calls[0][0]);
  expect(asked.pathname).toBe("/api/v1/map/shapes");
  expect(Object.fromEntries(asked.searchParams)).toEqual({ level: "local_body", within: SEAT, v: "ab12" });
});

it("does not let the browser keep shapes of another version", async () => {
  api(200, { map_version: "cd34", features: [], missing: [], sources: [] });
  expect((await get("shapes", { level: "ac", within: SEAT, v: "ab13" })).headers.get("Cache-Control")).toBe("no-store");
});

it.each([
  { level: "district", within: SEAT, v: "ab12" },
  { level: "ward", within: "../../staff/v1/users", v: "ab12" },
  { level: "ward", within: SEAT, v: "" },
])("refuses a request the map does not make: %o", async (query) => {
  const fetch = api(200, {});
  expect((await get("shapes", query)).status).toBe(400);
  expect(fetch).not.toHaveBeenCalled();
});

it("answers 404 while the map is off, and 502 when the API fails", async () => {
  api(404, null, "map_off");
  const off = await get("shapes", { level: "ac", within: SEAT, v: "ff01" });
  expect([off.status, await off.json()]).toEqual([404, { error: "map_off" }]);
  api(500, null, "server_error");
  expect((await get("shapes", { level: "ac", within: SEAT, v: "ff02" })).status).toBe(502);
});
