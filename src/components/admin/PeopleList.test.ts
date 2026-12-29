import { describe, expect, it } from "vitest";
import { peopleParams, rowName, viewFilters, waitingByRecord } from "./PeopleList";

describe("peopleParams", () => {
  const base = { q: "", page: 1, sort: "", published: "", complete: "", missingMl: false, needsChecking: false } as const;

  it("sends only paging when no filter is set", () => {
    expect(peopleParams(base, 10).toString()).toBe("page=1&page_size=10");
  });

  it("maps every filter to the API's query names", () => {
    const p = peopleParams({ ...base, q: "  ravi ", page: 3, sort: "-completeness", published: "false", complete: "true", missingMl: true, needsChecking: true }, 10);
    expect(Object.fromEntries(p)).toEqual({
      page: "3",
      page_size: "10",
      q: "ravi",
      sort: "-completeness",
      published: "false",
      complete: "true",
      missing: "name_ml",
      needs_checking: "true",
    });
  });
});

describe("viewFilters", () => {
  it("turns a button into the API's filter, and ignores an unknown one", () => {
    const search = { q: "", sort: "", page: 1 };
    expect(peopleParams(viewFilters({ ...search, view: "incomplete" }), 10).get("complete")).toBe("false");
    expect(peopleParams(viewFilters({ ...search, view: "unpublished" }), 10).get("published")).toBe("false");
    expect(peopleParams(viewFilters({ ...search, view: "nonsense" }), 10).toString()).toBe("page=1&page_size=10");
  });
});

describe("rowName", () => {
  it("falls back to the record it points at, then the ID", () => {
    expect(rowName({ id: "x", label: "Own name" })).toBe("Own name");
    expect(rowName({ id: "x", label: null, values: { person_id: { value: "p", label: "Sample Person" }, starts_on: { value: "2026" }, post_id: { value: "p", label: "MLA, Aluva" } } })).toBe("MLA, Aluva");
    expect(rowName({ id: "x", label: null })).toBe("x");
  });
});

describe("waitingByRecord", () => {
  it("groups the values of one record together", () => {
    const w = (claim_id: string, record: string) => ({ claim_id, record, record_label: null, kind: "person", field_label: "", value: "", value_label: null });
    expect(waitingByRecord([w("1", "a"), w("2", "b"), w("3", "a")]).map((g) => [g.record, g.values.length])).toEqual([
      ["a", 2],
      ["b", 1],
    ]);
  });
});
