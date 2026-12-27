import { describe, expect, it, vi } from "vitest";
import type { PlaceDetail, Representative } from "../types";

const KOCHI = "ocd-division/country:in/state:kl/mcorp:252220";
const seat = (n: number, en: string) => ({ id: `ocd-division/country:in/state:kl/delimitation:2008/ac:${n}`, name: { en }, number: n, type: "assembly_constituency" });
const rep = (level: string, name: string, forPlace: object): Representative =>
  ({ level, role: level, is_current: true, person: { id: `pap-person:${name}`, name: { en: name }, slug: name.toLowerCase() }, for_place: forPlace, party: null }) as unknown as Representative;

const seats = [seat(80, "Kochi"), seat(81, "Thripunithura"), seat(82, "Ernakulam"), seat(83, "Thrikkakara")];
const detail = {
  id: KOCHI,
  local_body_type: "mcorp",
  name: { value: { en: "Kochi Corporation" } },
  assembly_seats: seats,
  coverage: [],
  representatives: [
    rep("mp", "Hibi Eden", { id: "ocd-division/country:in/state:kl/delimitation:2008/pc:12", name: { en: "Ernakulam" }, type: "lok_sabha_constituency" }),
    ...seats.map((s, i) => rep("mla", ["Mohammed Shiyas", "Deepak Joy", "T. J. Vinod", "Uma Thomas"][i], s)),
  ],
} as unknown as PlaceDetail;

vi.mock("../services", () => ({
  findPlaceBySlug: async () => ({ id: KOCHI, type: "local_body" }),
  getPlace: async () => detail,
  getWards: async () => [],
  getComposition: async () => null,
  getFunds: async () => ({ positions: [] }),
  getLoans: async () => ({ loans: [], debt: null }),
  placeIndex: async () => ({ byId: new Map() }),
  sharedPersonSlugs: async () => new Set(),
}));

const { loadPlace } = await import("./places");

describe("loadPlace: local body spanning several assembly seats (#68)", () => {
  it("puts the MP and every MLA in the chain, then the body's head slot", async () => {
    const entry = await loadPlace("kochi-corporation");
    if (entry?.kind !== "corporation") throw new Error(`expected a corporation, got ${entry?.kind}`);
    const names = entry.place.chain.map((c) => c.name.en);
    expect(names).toEqual(["Hibi Eden", "Mohammed Shiyas", "Deepak Joy", "T. J. Vinod", "Uma Thomas", "Not added yet"]);
    expect(entry.place.chain[1].label.en).toContain("Kochi");
    expect(entry.place.chain[4].label.en).toContain("Thrikkakara");
  });
});
