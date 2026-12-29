import { describe, expect, it } from "vitest";
import { peopleParams } from "./PeopleList";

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
