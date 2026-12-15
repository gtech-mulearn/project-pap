import { describe, expect, it } from "vitest";
import { CURRENT_TERMS, TERMS, fetchDistrict } from "@/lib/mock-data";
import { placeMeta, placePath, toGlanceValues } from ".";

describe("fetchDistrict (mock adapter)", () => {
  it("returns Ernakulam's places as Figma 04 lists them", async () => {
    const detail = await fetchDistrict("ernakulam");
    expect(detail?.lokSabha.assemblyCount).toBe(7);
    expect(detail?.assembly.map((place) => place.slug)).toEqual([
      "kalamassery",
      "paravur",
      "vypeen",
      "kochi",
      "thrippunithura",
      "ernakulam",
      "thrikkakara",
    ]);
    expect(detail?.corporations).toHaveLength(1);
  });

  it("leaves a missing member's name empty, never as a made-up value", async () => {
    const detail = await fetchDistrict("ernakulam");
    expect(detail?.assembly[1].holderName).toBeNull();
  });

  it("has no records for a district after the pilot", async () => {
    expect(await fetchDistrict("kollam")).toBeNull();
  });
});

describe("toGlanceValues", () => {
  it("works out the totals the cards show", async () => {
    const detail = await fetchDistrict("ernakulam");
    const values = toGlanceValues(detail!.glance, "Ernakulam", "en");
    expect(values.reps).toBe("8");
    expect(values.funds).toBe("45.25");
    expect(values.plan).toBe("160");
    expect(values.district).toBe("Ernakulam");
  });
});

describe("placeMeta", () => {
  it("writes each row's second line as Figma 04 shows it", async () => {
    const detail = await fetchDistrict("ernakulam");
    expect(placeMeta(detail!.lokSabha, "en")).toBe("MP: [MP name] · 7 assembly constituencies");
    expect(placeMeta(detail!.assembly[0], "en")).toBe("MLA: [MLA name] · 6 local bodies");
    expect(placeMeta(detail!.assembly[1], "en")).toBe("Assembly constituency");
    expect(placeMeta(detail!.corporations[0], "en")).toBe("Mayor: [Mayor name]");
  });
});

describe("placePath", () => {
  it("links each kind of place to its own route", () => {
    expect(placePath({ kind: "lokSabha", slug: "ernakulam" })).toBe("/lok-sabha/ernakulam");
    expect(placePath({ kind: "assembly", slug: "kalamassery" })).toBe("/seat/kalamassery");
    expect(placePath({ kind: "corporation", slug: "kochi" })).toBe("/corporation/kochi");
  });
});

describe("terms", () => {
  it("starts on the current term of every group", () => {
    for (const id of Object.values(CURRENT_TERMS)) {
      expect(TERMS.find((term) => term.id === id)?.current).toBe(true);
    }
  });
});
