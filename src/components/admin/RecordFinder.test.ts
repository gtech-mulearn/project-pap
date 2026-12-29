import { describe, expect, it } from "vitest";
import { WORKED_OUT, activeFilters, cellText, shownCell, tableColumns, tableQuery, workedText } from "./RecordFinder";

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

describe("shownCell", () => {
  const field = (type: string) => ({ key: "x", type, label: "X", required: false });
  it("writes dates and paise as people do, and keeps a label", () => {
    expect(shownCell({ value: "2026-05-05" }, field("date"))).toBe("5 May 2026");
    expect(shownCell({ value: 12500000 }, field("paise"))).not.toBe("12500000");
    expect(shownCell({ value: "2026-05-05", label: "Start" }, field("date"))).toBe("Start");
    expect(shownCell({ value: "plain" }, field("text"))).toBe("plain");
  });
});

describe("tableColumns", () => {
  it("drops a column that repeats the name and puts its Malayalam under the name", () => {
    const rows = [{ label: "A", values: { "name.en": { value: "A" }, "name.ml": { value: "അ" }, colour: { value: "red" } } }];
    expect(tableColumns(["name.en", "name.ml", "colour"], rows)).toEqual({ shown: ["colour"], ml: "name.ml" });
  });
  it("leaves out ID parts and stops at what fits", () => {
    expect(tableColumns(["term_key", "a", "b", "c", "d", "e", "f"], []).shown).toEqual(["a", "b", "c", "d"]);
    expect(tableColumns(["a", "b", "c", "d"], [], 3).shown).toEqual(["a", "b"]);
  });
  it("keeps both when the name says something else", () => {
    const rows = [{ label: "A (B)", values: { "name.en": { value: "A" }, "name.ml": { value: "അ" } } }];
    expect(tableColumns(["name.en", "name.ml"], rows)).toEqual({ shown: ["name.en", "name.ml"], ml: null });
  });
});
