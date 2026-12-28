import { describe, expect, it, vi } from "vitest";

/** The fake API: each test sets how /records/{hash} answers; `calls` counts the requests. */
const api = vi.hoisted(() => ({ answer: (async () => ({})) as (path: string) => Promise<unknown>, calls: 0 }));
vi.mock("@/lib/api/client", async (original) => ({
  ...(await original<typeof import("@/lib/api/client")>()),
  apiGet: (path: string) => (api.calls++, api.answer(path)),
}));

const { ApiError } = await import("@/lib/api/client");
const { isKnownSource } = await import("./known-pages");

describe("isKnownSource", () => {
  it("is false for a source the API answers 404 for, true for one it finds, and asks once per source", async () => {
    api.calls = 0;
    api.answer = async (path) => {
      if (path === "/records/000000000000") throw new ApiError(404, "not_found", "No source record with this ID.", path);
      return {};
    };
    expect(await isKnownSource("000000000000")).toBe(false);
    expect(await isKnownSource("afc322dfed26")).toBe(true);
    expect(await isKnownSource("AFC322DFED26")).toBe(true);
    expect(api.calls).toBe(2);
  });

  it("lets the page decide (null) when the API cannot be read, and does not keep that answer", async () => {
    api.calls = 0;
    api.answer = async (path) => {
      throw new ApiError(0, "network", "down", path);
    };
    expect(await isKnownSource("111111111111")).toBeNull();
    expect(await isKnownSource("111111111111")).toBeNull();
    expect(api.calls).toBe(2);
  });
});
