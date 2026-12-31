import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import shared from "@/messages/shared.json";
import { DISTRICTS, isLiveDistrict } from ".";

describe("DISTRICTS", () => {
  it("lists the 14 districts once each", () => {
    expect(DISTRICTS).toHaveLength(14);
    expect(new Set(DISTRICTS.map((d) => d.slug)).size).toBe(14);
  });

  it("has Ernakulam as the only live district", () => {
    expect(DISTRICTS.filter((d) => d.live).map((d) => d.slug)).toEqual(["ernakulam"]);
    expect(isLiveDistrict("ernakulam")).toBe(true);
    expect(isLiveDistrict("thiruvananthapuram")).toBe(false);
  });

  it("has a name and a landmark caption for every district", () => {
    const texts = { ...en, ...shared.en };
    for (const { slug } of DISTRICTS) {
      expect(texts).toHaveProperty([`district.${slug}.name`]);
      expect(texts).toHaveProperty([`district.${slug}.landmark`]);
    }
  });
});
