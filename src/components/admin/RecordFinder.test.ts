import { describe, expect, it } from "vitest";
import { WORKED_OUT, activeFilters, cellText, tableQuery, workedText } from "./RecordFinder";

describe("table cells", () => {
  it("shows the readable label, else the value in words", () => {
    expect(cellText({ value: "female", label: "Female" })).toBe("Female");
    expect(cellText({ value: "Test One" })).toBe("Test One");
    expect(cellText({ value: true })).toBe("Yes");
    expect(cellText({ value: 0 })).toBe("0");
    expect(cellText({ value: null })).toBe("—");
    expect(cellText(undefined)).toBe("—");
  });
});

describe("worked-out columns", () => {
  it("puts names, lists, counts, yes/no and dates in words", () => {
    expect(workedText({ id: "x", label: "UDF" })).toBe("UDF");
    expect(workedText([{ label: "A" }, { label: "B" }])).toBe("A, B");
    expect(workedText(1234567)).toBe("12,34,567");
    expect(workedText(false)).toBe("No");
    expect(workedText(null)).toBe("—");
    expect(workedText("2026-12-18T14:51:11.771563+00:00")).toBe("18 Dec 2026");
  });

  it("names a column for every kind that works some out", () => {
    expect(WORKED_OUT.source_record.map((c) => c.key)).toEqual(["hash12", "file", "cited", "added_at"]);
    const cited = WORKED_OUT.source_record.find((c) => c.key === "cited")!;
    expect(cited.text!({ claims: 1601, records: 799, sort: 799 })).toBe("799 records (1,601 values)");
  });
});

describe("table address", () => {
  it("turns the address into the API query, page size 25, 50 or 100", () => {
    const query = tableQuery(new URLSearchParams("kind=person&q=hibi&size=100&gender_code=female"), 25);
    expect(Object.fromEntries(query)).toEqual({ q: "hibi", gender_code: "female", page: "1", page_size: "25" });
    expect(tableQuery(new URLSearchParams("kind=person&size=7&page=-2"), 10).toString()).toBe("page=1&page_size=10");
  });

  it("shows each filter in use as a chip, not the page, size or sort", () => {
    const fields = [{ key: "gender_code", type: "code", label: "Gender", required: false, codes: ["female"] }];
    const chips = activeFilters(new URLSearchParams("kind=person&page=2&sort=-label&q=hibi&withdrawn=false&gender_code=female"), fields);
    expect(chips).toEqual([
      ["q", "Search: “hibi”"],
      ["withdrawn", "Live only"],
      ["gender_code", "Gender: Female"],
    ]);
  });
});
