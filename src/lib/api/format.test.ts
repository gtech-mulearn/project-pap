import { describe, expect, it } from "vitest";
import { langsOf, noneInLang, officeTermRange, otherLang } from "./format";

describe("officeTermRange", () => {
  it("gives an Assembly / Lok Sabha term its first year only: no end year is worked out", () => {
    expect(officeTermRange("2021")).toBe("2021");
    expect(officeTermRange("2024", "2024-06-04", null)).toBe("2024");
    expect(officeTermRange("2026", "2026-05-05")).toBe("2026");
  });

  it("reads a council term range, with a hyphen or an en dash", () => {
    expect(officeTermRange("2025-2030")).toBe("2025–2030");
    expect(officeTermRange("2025–2030")).toBe("2025–2030");
    expect(officeTermRange(" 2025 - 2030 ")).toBe("2025–2030");
  });

  it("starts a by-election winner's term at start_on (term 2021 from 2022-06-15)", () => {
    expect(officeTermRange("2021", "2022-06-15")).toBe("2022");
    expect(officeTermRange("2021", "2022-06-15", "2026-05-06")).toBe("2022–2026");
  });

  it("ends a term at end_on, and shows one year when it began and ended in it", () => {
    expect(officeTermRange("2019", "2019-05-25", "2024-06-05")).toBe("2019–2024");
    expect(officeTermRange("2021", "2021-05-03", "2021-12-22")).toBe("2021");
    expect(officeTermRange("2019", "2019-05-23", "2023-01-10")).toBe("2019–2023");
  });

  it("returns null without a usable term, and never guesses one from dates", () => {
    expect(officeTermRange(null)).toBeNull();
    expect(officeTermRange(undefined, "2022-06-03")).toBeNull();
    expect(officeTermRange("")).toBeNull();
    expect(officeTermRange("abc")).toBeNull();
    expect(officeTermRange("21")).toBeNull();
  });

  it("ignores a date it cannot read", () => {
    expect(officeTermRange("2021", "not-a-date")).toBe("2021");
    expect(officeTermRange("2021", "2021-05-03", "")).toBe("2021");
    expect(officeTermRange("2025-2030", "", "not-a-date")).toBe("2025–2030");
  });
});

describe("the languages a text is on record in (#249)", () => {
  it("counts a null, blank or missing text as absent", () => {
    expect(langsOf({ en: "A road", ml: "റോഡ്" })).toEqual(["en", "ml"]);
    expect(langsOf({ en: null, ml: "റോഡ്" } as never)).toEqual(["ml"]);
    expect(langsOf({ en: "A road", ml: " " })).toEqual(["en"]);
    expect(langsOf({})).toEqual([]);
    expect(langsOf(null)).toEqual([]);
  });

  it("names the other language only when the page's is missing", () => {
    expect(otherLang(["ml"], "en")).toBe("ml");
    expect(otherLang(["en"], "ml")).toBe("en");
    expect(otherLang(["en", "ml"], "ml")).toBeUndefined();
    expect(otherLang([], "en")).toBeUndefined();
  });

  it("finds a list without the page's language, and never an empty one", () => {
    expect(noneInLang([["ml"], []], "en")).toBe(true);
    expect(noneInLang([["ml"], ["en", "ml"]], "en")).toBe(false);
    expect(noneInLang([[]], "en")).toBe(false);
    expect(noneInLang([], "en")).toBe(false);
  });
});
