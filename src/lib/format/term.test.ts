import { describe, expect, it } from "vitest";
import { termRange, TERM_LENGTH_YEARS } from "./term";

describe("termRange", () => {
  it("keeps the five-year length for the API's people filter only", () => {
    expect(TERM_LENGTH_YEARS).toBe(5);
  });

  it("is one year when it began and ended in it", () => {
    expect(termRange(2021, 2021)).toBe("2021");
  });

  it("uses the real end year when given", () => {
    expect(termRange(2022, 2026)).toBe("2022–2026");
    expect(termRange(2025, 2030)).toBe("2025–2030");
  });

  it("joins the years with an en dash", () => {
    expect(termRange(2019, 2024)).toContain("–");
    expect(termRange(2019, 2024)).not.toContain("-");
  });
});
