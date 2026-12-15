import { beforeEach, describe, expect, it, vi } from "vitest";
import { headFixture, mpFixture, personFixture } from "./person.fixture";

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

  it("knows the mla, mp and local body head offices", () => {
    expect(isOffice("mla")).toBe(true);
    expect(isOffice("mp")).toBe(true);
    expect(["mayor", "chairperson", "president", "councillor", "member"].every(isOffice)).toBe(true);
    expect(isOffice("candidate")).toBe(false);
    expect(isOffice("vice_president")).toBe(false);
  });

  it("moves a local body head to their role, and has no tabs for them", async () => {
    prefetch.mockResolvedValue({ queryClient: {}, person: headFixture });
    await expect(loadOfficePage({ lang: "en", office: "mayor", slug: headFixture.slug }, "")).rejects.toThrow(
      "REDIRECT /chairperson/jamal-manakkadan",
    );
    await expect(loadOfficePage({ lang: "en", office: "mla", slug: headFixture.slug }, "/position")).rejects.toThrow(
      "NOT_FOUND",
    );
    prefetch.mockClear();
    await expect(loadOfficePage({ lang: "en", office: "mayor", slug: "x" }, "/funds")).rejects.toThrow("NOT_FOUND");
    await expect(loadOfficePage({ lang: "en", office: "councillor", slug: "x" }, "/sources")).rejects.toThrow("NOT_FOUND");
    expect(prefetch).not.toHaveBeenCalled();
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
