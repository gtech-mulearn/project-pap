import { describe, expect, it } from "vitest";
import { paiseToRupees, parseValue, rupeesToPaise, type FieldSpec } from "./client";

const field = (type: string, extra: Partial<FieldSpec> = {}): FieldSpec => ({ key: "k", label: "K", required: false, type, ...extra });

describe("parseValue (API reference §29 value types)", () => {
  it("treats an empty box as no value", () => {
    expect(parseValue(field("paise"), "  ")).toEqual({});
  });

  it("takes paise as whole non-negative numbers only", () => {
    expect(parseValue(field("paise"), "350000000")).toEqual({ value: 350000000 });
    for (const bad of ["35 lakh", "12.5", "-1", "1,000"]) expect(parseValue(field("paise"), bad).error).toBeTruthy();
  });

  it("checks dates, years, booleans and codes", () => {
    expect(parseValue(field("date"), "2026-03-31")).toEqual({ value: "2026-03-31" });
    expect(parseValue(field("date"), "2026-02-30").error).toBeTruthy();
    expect(parseValue(field("year"), "2025")).toEqual({ value: 2025 });
    expect(parseValue(field("bool"), "false")).toEqual({ value: false });
    expect(parseValue(field("code", { codes: ["gp", "mty"] }), "mty")).toEqual({ value: "mty" });
    expect(parseValue(field("code", { codes: ["gp", "mty"] }), "xx").error).toBeTruthy();
  });

  it("needs Malayalam script in .ml text and refuses contact details", () => {
    expect(parseValue(field("text", { language: "ml" }), "Kalamassery").error).toBeTruthy();
    expect(parseValue(field("text", { language: "ml" }), "കളമശ്ശേരി")).toEqual({ value: "കളമശ്ശേരി" });
    expect(parseValue(field("text"), "mail me at a@b.in").error).toBeTruthy();
    expect(parseValue(field("text"), "call 98470 12345").error).toBeTruthy();
    expect(parseValue(field("text"), "Road work 2026-03-31")).toEqual({ value: "Road work 2026-03-31" });
  });
});

describe("rupee amounts (admin notes N6)", () => {
  it("turns typed rupees into whole paise", () => {
    expect(rupeesToPaise("1,20,00,000")).toBe("1200000000");
    expect(rupeesToPaise("₹ 12.5")).toBe("1250");
    expect(rupeesToPaise("0.05")).toBe("5");
    expect(rupeesToPaise("0")).toBe("0");
  });
  it("leaves anything else as typed so parseValue refuses it", () => {
    expect(rupeesToPaise("35 lakh")).toBe("35 lakh");
    expect(rupeesToPaise("-10")).toBe("-10");
    expect(rupeesToPaise("1.234")).toBe("1.234");
  });
  it("round-trips stored paise", () => {
    expect(paiseToRupees(12000000000)).toBe("120000000");
    expect(paiseToRupees(1250)).toBe("12.50");
    expect(rupeesToPaise(paiseToRupees(1205))).toBe("1205");
  });
});
