import { describe, expect, it } from "vitest";
import { ELECTION_NOW, ELECTIONS, findElection } from "./elections";
import { electionKind, electionView, peopleQuery } from "./api/elections";

describe("findElection", () => {
  it("finds an election by its ?election= key", () => {
    expect(findElection("lok-sabha-2019")).toEqual({ key: "lok-sabha-2019", type: "pc_general", year: 2019 });
    expect(findElection(["assembly-2021", "lok-sabha-2024"])?.key).toBe("assembly-2021");
  });

  it("returns null (= Now) for no param, 'none' or an unknown key", () => {
    expect(findElection(undefined)).toBeNull();
    expect(findElection(ELECTION_NOW)).toBeNull();
    expect(findElection("assembly-1999")).toBeNull();
    expect(findElection("")).toBeNull();
  });

  it("has unique keys", () => {
    expect(new Set(ELECTIONS.map((e) => e.key)).size).toBe(ELECTIONS.length);
  });
});

describe("peopleQuery / electionView", () => {
  it("maps an election to the API people filters for its term", () => {
    expect(peopleQuery(findElection("lok-sabha-2019")!)).toEqual({ electionType: "lok_sabha", tenure: "2019-2024", term: "2019" });
    expect(peopleQuery(findElection("assembly-2021")!)).toEqual({ electionType: "assembly", tenure: "2021-2026", term: "2021" });
  });

  it("is 'now' without an election, else the election's kind and year, with no worked-out end year to show", () => {
    expect(electionView(null)).toEqual({ kind: "now" });
    const view = electionView(findElection("assembly-2026"));
    expect(view.kind).toBe("assembly");
    expect(view).toEqual({
      kind: "assembly",
      key: "assembly-2026",
      year: 2026,
      query: { electionType: "assembly", tenure: "2026-2031", term: "2026" },
    });
  });
});

describe("electionKind", () => {
  it("maps the election code to the API people filter", () => {
    expect(electionKind(findElection("assembly-2026")!)).toBe("assembly");
    expect(electionKind(findElection("assembly-2021")!)).toBe("assembly");
    expect(electionKind(findElection("lok-sabha-2024")!)).toBe("lok_sabha");
    expect(electionKind(findElection("lok-sabha-2019")!)).toBe("lok_sabha");
  });

  it("covers every election in the filter", () => {
    for (const e of ELECTIONS) expect(["assembly", "lok_sabha"]).toContain(electionKind(e));
  });
});
