import { describe, expect, it } from "vitest";
import { officeDates, officeOf, pastOfficeYears } from "./office";

describe("officeOf", () => {
  it("gives each office row its page office", () => {
    expect(officeOf({ level: "mla", role: "mla" })).toBe("mla");
    expect(officeOf({ level: "local_body_head", role: "chairperson" })).toBe("chairperson");
    expect(officeOf({ level: "ward_member", role: "councillor" })).toBe("councillor");
    // A panchayat's ward members have the role "ward_member".
    expect(officeOf({ level: "ward_member", role: "ward_member" })).toBe("member");
  });

  it("has no page for other offices", () => {
    expect(officeOf({ level: "local_body_deputy", role: "vice_president" })).toBeNull();
    expect(officeOf({ level: "local_body_head", role: "vice_president" })).toBeNull();
    expect(officeOf({ level: "minister", role: "minister" })).toBeNull();
  });
});

describe("officeDates (an office held now)", () => {
  it("shows the day it started, in both languages", () => {
    const office = { start: "2024-06-04", term: { start: "2024", end: null } };
    expect(officeDates("en", office)).toBe("Since 4 Jun 2024");
    expect(officeDates("ml", office)).toBe("4 ജൂൺ 2024 മുതൽ");
  });

  it("shows the election year without a start date, and nothing without either", () => {
    expect(officeDates("en", { start: null, term: { start: "2024", end: null } })).toBe("From 2024");
    expect(officeDates("ml", { start: null, term: { start: "2024", end: null } })).toBe("2024 മുതൽ");
    expect(officeDates("en", { start: null, term: null })).toBeNull();
  });

  it("keeps a council's term from the API", () => {
    const office = { start: "2025-12-21", term: { start: "2025", end: "2030" } };
    expect(officeDates("en", office)).toBe("Term 2025 to 2030");
    expect(officeDates("ml", office)).toBe("കാലാവധി 2025 മുതൽ 2030 വരെ");
  });
});

describe("pastOfficeYears", () => {
  it("shows both years when the API sends the end", () => {
    expect(pastOfficeYears("en", { start: "2019", end: "2024" })).toBe("2019 to 2024");
    expect(pastOfficeYears("ml", { start: "2019", end: "2024" })).toBe("2019 മുതൽ 2024 വരെ");
  });

  it("shows one year without an end, never as if still held", () => {
    for (const lang of ["en", "ml"] as const) expect(pastOfficeYears(lang, { start: "2021", end: null })).toBe("2021");
    expect(pastOfficeYears("en", null)).toBeNull();
  });
});
