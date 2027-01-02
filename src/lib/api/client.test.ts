import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError, apiBaseUrl, apiGet, apiGetAll } from "./client";

const timeout = () => Object.assign(new Error("timed out"), { name: "TimeoutError" });
const answer = (status: number, body: object) => new Response(JSON.stringify(body), { status });
const ok = { data: { id: "x" }, has_error: false, meta: { lang: "en" } };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("names the missing variable when PAP_API_BASE_URL is not set", () => {
  vi.stubEnv("PAP_API_BASE_URL", "");
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => apiBaseUrl()).toThrow("PAP_API_BASE_URL is not set");
  expect(log).toHaveBeenCalledWith(expect.stringContaining("PAP_API_BASE_URL is not set"));
  log.mockRestore();
});

describe("apiGet retries", () => {
  it("tries once more when the API does not answer in time", async () => {
    const fetch = vi.fn().mockRejectedValueOnce(timeout()).mockResolvedValueOnce(answer(200, ok));
    vi.stubGlobal("fetch", fetch);
    expect(await apiGet("/people/hibi-eden")).toEqual({ id: "x" });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("gives up after the second try", async () => {
    const fetch = vi.fn().mockRejectedValue(timeout());
    vi.stubGlobal("fetch", fetch);
    // A path no other test loads: a good answer seen before would be served instead (see "last good answer").
    await expect(apiGet("/people/never-loaded")).rejects.toMatchObject({ code: "network" });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("does not retry an error answer, and keeps its details", async () => {
    const body = { data: null, has_error: true, status: 409, error: { code: "shared_slug", message: "Two.", details: { people: [{ id: "a" }] } } };
    const fetch = vi.fn().mockResolvedValue(answer(409, body));
    vi.stubGlobal("fetch", fetch);
    const err = await apiGet("/people/seena").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ code: "shared_slug", details: { people: [{ id: "a" }] } });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("apiGet answers of another shape (#14)", () => {
  it.each([["null", null], ["a list", []], ["text", "ok"]])("reports %s as invalid_response", async (_, body) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 200 })));
    await expect(apiGet("/people/odd-shape")).rejects.toMatchObject({ name: "ApiError", code: "invalid_response" });
  });

  it.each([["no meta", { data: [] }], ["data that is not a list", { data: {}, meta: {} }]])("reports a list answer with %s", async (_, body) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(answer(200, body)));
    await expect(apiGetAll("/places/odd-list")).rejects.toMatchObject({ name: "ApiError", code: "invalid_response" });
  });

  it("reports a bad later page, not only the first", async () => {
    const pages = [answer(200, { data: Array(100).fill({}), meta: { total: 150 } }), answer(200, { data: {}, meta: {} })];
    vi.stubGlobal("fetch", vi.fn(async () => pages.shift()));
    await expect(apiGetAll("/places/odd-second-page")).rejects.toMatchObject({ code: "invalid_response" });
  });

  it("reads every page of a long list in order, six at a time (#231)", async () => {
    let open = 0;
    let most = 0;
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      most = Math.max(most, ++open);
      await new Promise((done) => setTimeout(done));
      open--;
      const offset = Number(new URL(url).searchParams.get("offset"));
      return answer(200, { data: Array.from({ length: 100 }, (_, i) => offset + i), meta: { total: 2000 } });
    }));
    expect(await apiGetAll("/places/long")).toEqual(Array.from({ length: 2000 }, (_, i) => i));
    expect(most).toBe(6);
  });

  it("does not keep a bad list as the last good answer", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(answer(200, { data: [{ id: "x" }], meta: {} })));
    await apiGetAll("/places/kept");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(answer(200, { data: {}, meta: {} })));
    await expect(apiGetAll("/places/kept")).rejects.toMatchObject({ code: "invalid_response" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(timeout()));
    expect(await apiGetAll("/places/kept")).toEqual([{ id: "x" }]);
  });

  it("logs a field of another type once, and still gives the answer", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async () => answer(200, { data: [{ id: 1 }, { id: 2 }], meta: {} })));
    const schema = z.array(z.object({ id: z.string() }));
    expect(await apiGet("/odd/field", undefined, { schema })).toEqual([{ id: 1 }, { id: 2 }]);
    await apiGet("/odd/field", undefined, { schema });
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).toContain("/odd #.id");
    log.mockRestore();
  });
});

describe("apiGet last good answer (#57)", () => {
  it("serves the last good answer when the API cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(answer(200, ok)));
    expect(await apiGet("/records/3f65debe155a")).toEqual({ id: "x" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(timeout()));
    expect(await apiGet("/records/3f65debe155a")).toEqual({ id: "x" });
  });

  it("does not hide an error answer behind the last good one", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(answer(200, ok)));
    await apiGet("/records/aaaaaaaaaaaa");
    const gone = { data: null, has_error: true, status: 404, error: { code: "not_found", message: "Gone." } };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(answer(404, gone)));
    await expect(apiGet("/records/aaaaaaaaaaaa")).rejects.toMatchObject({ code: "not_found" });
  });

  it("serves the last good answer when the gateway answers 502, 503 or 504", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(answer(200, ok)));
    await apiGet("/records/bbbbbbbbbbbb");
    for (const status of [502, 503, 504]) {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>Bad gateway</html>", { status })));
      expect(await apiGet("/records/bbbbbbbbbbbb")).toEqual({ id: "x" });
    }
  });

  it("serves the last good answer when the API answers 429 (#96)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(answer(200, ok)));
    await apiGet("/people/v-d-satheesan");
    const limited = { data: null, has_error: true, status: 429, error: { code: "too_many_requests", message: "Slow down." } };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(answer(429, limited)));
    expect(await apiGet("/people/v-d-satheesan")).toEqual({ id: "x" });
  });

  it("still fails on a 429 when nothing is saved", async () => {
    const limited = { data: null, has_error: true, status: 429, error: { code: "too_many_requests", message: "Slow down." } };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(answer(429, limited)));
    await expect(apiGet("/people/uma-thomas")).rejects.toMatchObject({ status: 429, code: "too_many_requests" });
  });

  it("serves the last good answer after one try, not two", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(answer(200, ok)));
    await apiGet("/records/cccccccccccc");
    const fetch = vi.fn().mockRejectedValue(timeout());
    vi.stubGlobal("fetch", fetch);
    expect(await apiGet("/records/cccccccccccc")).toEqual({ id: "x" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("does not serve an answer older than a day", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(answer(200, ok)));
      await apiGet("/records/dddddddddddd");
      vi.setSystemTime(Date.now() + 24 * 60 * 60 * 1000 + 1);
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(timeout()));
      await expect(apiGet("/records/dddddddddddd")).rejects.toMatchObject({ code: "network" });
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>Bad gateway</html>", { status: 502 })));
      await expect(apiGet("/records/dddddddddddd")).rejects.toMatchObject({ code: "invalid_response" });
    } finally {
      vi.useRealTimers();
    }
  });
});
