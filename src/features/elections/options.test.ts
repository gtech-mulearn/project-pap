import { describe, expect, it } from "vitest";
import { routes } from "@/lib/routes";
import { ELECTIONS, ELECTION_NOW, findElection } from "@/lib/elections";
import { electionFilterOptions } from "./options";

describe("electionFilterOptions", () => {
  for (const lang of ["en", "ml"] as const) {
    it(`lists Now then the 4 elections (${lang}), never empty`, () => {
      const options = electionFilterOptions(lang);
      expect(options).toHaveLength(5);
      expect(options[0].key).toBe(ELECTION_NOW);
      expect(options.slice(1).map((o) => o.key)).toEqual(ELECTIONS.map((e) => e.key));
      for (const o of options) expect(o.label.length).toBeGreaterThan(0);
    });
  }

  it("labels each election with its kind and year only, in both languages", () => {
    const en = electionFilterOptions("en");
    expect(en.map((o) => o.label)).toEqual([
      "Now (current representatives)",
      "Assembly election 2026",
      "Assembly election 2021",
      "Lok Sabha election 2024",
      "Lok Sabha election 2019",
    ]);
    expect(electionFilterOptions("ml").slice(1).map((o) => o.label)).toEqual([
      "നിയമസഭാ തിരഞ്ഞെടുപ്പ് 2026",
      "നിയമസഭാ തിരഞ്ഞെടുപ്പ് 2021",
      "ലോക്സഭാ തിരഞ്ഞെടുപ്പ് 2024",
      "ലോക്സഭാ തിരഞ്ഞെടുപ്പ് 2019",
    ]);
  });

  it("links through routes.browse: Now to /browse, an election to ?election=<key>", () => {
    const options = electionFilterOptions("en");
    expect(options[0].href).toBe(routes.browse());
    for (const o of options.slice(1)) expect(o.href).toBe(routes.browse({ election: findElection(o.key)!.key }));
  });

  it("has exactly one option for each key the page can mark as current", () => {
    const keys = electionFilterOptions("en").map((o) => o.key);
    for (const current of [ELECTION_NOW, ...ELECTIONS.map((e) => e.key)]) {
      expect(keys.filter((k) => k === current)).toHaveLength(1);
    }
  });
});
