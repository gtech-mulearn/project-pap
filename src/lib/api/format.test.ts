import { describe, expect, it } from "vitest";
import { officeTermRange } from "./format";

describe("officeTermRange", () => {
  it("reads an Assembly / Lok Sabha term (election year) as five years", () => {
    expect(officeTermRange("2021")).toBe("2021–2026");
    expect(officeTermRange("2024")).toBe("2024–2029");
  });

  it("reads a council term range, with a hyphen or an en dash", () => {
    expect(officeTermRange("2025-2030")).toBe("2025–2030");
    expect(officeTermRange("2025–2030")).toBe("2025–2030");
    expect(officeTermRange(" 2025 - 2030 ")).toBe("2025–2030");
  });

  it("starts a by-election winner's term at start_on (term 2021 from 2022-06-03)", () => {
    expect(officeTermRange("2021", "2022-06-03")).toBe("2022–2026");
  });

  it("ends a term that ended early at end_on", () => {
    expect(officeTermRange("2021", null, "2021-12-22")).toBe("2021–2021");
    expect(officeTermRange("2019", "2019-05-23", "2023-01-10")).toBe("2019–2023");
  });

  it("keeps the term-length rule when the dates are missing (Thrikkakara 2022 by-election row has no start_on yet)", () => {
    expect(officeTermRange("2021", null, null)).toBe("2021–2026");
    expect(officeTermRange("2024", "2024-06-04", null)).toBe("2024–2029");
  });

  it("returns null without a usable term, and never guesses one from dates", () => {
    expect(officeTermRange(null)).toBeNull();
    expect(officeTermRange(undefined, "2022-06-03")).toBeNull();
    expect(officeTermRange("")).toBeNull();
    expect(officeTermRange("abc")).toBeNull();
    expect(officeTermRange("21")).toBeNull();
  });

  it("ignores a date it cannot read", () => {
    expect(officeTermRange("2021", "not-a-date")).toBe("2021–2026");
  });
});
