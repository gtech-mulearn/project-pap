import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiGet } from "./client";

const timeout = () => Object.assign(new Error("timed out"), { name: "TimeoutError" });
const answer = (status: number, body: object) => new Response(JSON.stringify(body), { status });
const ok = { data: { id: "x" }, has_error: false, meta: { lang: "en" } };

afterEach(() => vi.unstubAllGlobals());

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
    await expect(apiGet("/people/hibi-eden")).rejects.toMatchObject({ code: "network" });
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
