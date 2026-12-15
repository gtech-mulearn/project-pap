import { beforeEach, describe, expect, it, vi } from "vitest";
import { mpFixture, personFixture } from "./person.fixture";

const prefetch = vi.hoisted(() => vi.fn());
vi.mock("./queries", () => ({ prefetchPersonOverview: prefetch }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  permanentRedirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));

const { isOffice, loadOfficePage } = await import("./page");

describe("loadOfficePage", () => {
  beforeEach(() => prefetch.mockReset());

  it("knows only the mla and mp offices", () => {
    expect(isOffice("mla")).toBe(true);
    expect(isOffice("mp")).toBe(true);
    expect(isOffice("candidate")).toBe(false);
  });

  it("returns the person under their own office", async () => {
    prefetch.mockResolvedValue({ queryClient: {}, person: personFixture });
    const page = await loadOfficePage({ lang: "en", office: "mla", slug: personFixture.slug }, "");
    expect(page.person).toBe(personFixture);
  });

  it("moves a person opened under the other office, keeping the tab and language", async () => {
    prefetch.mockResolvedValue({ queryClient: {}, person: mpFixture });
    await expect(loadOfficePage({ lang: "ml", office: "mla", slug: "hibi-eden" }, "/position")).rejects.toThrow(
      "REDIRECT /ml/mp/hibi-eden/position",
    );
  });

  it("is not found for an unknown office or person, without asking the API for a bad office", async () => {
    await expect(loadOfficePage({ lang: "en", office: "district", slug: "x" }, "")).rejects.toThrow("NOT_FOUND");
    expect(prefetch).not.toHaveBeenCalled();
    prefetch.mockResolvedValue({ queryClient: {}, person: null });
    await expect(loadOfficePage({ lang: "en", office: "mla", slug: "nobody" }, "")).rejects.toThrow("NOT_FOUND");
  });
});
