import { describe, expect, it } from "vitest";
import { StaffError, isoToDmy, offerTarget, paiseToRupees, parseValue, rupeesToPaise, type FieldSpec } from "./client";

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
    // Staff type dates day first (guideline 4); the API still gets YYYY-MM-DD.
    expect(parseValue(field("date"), "31-03-2026")).toEqual({ value: "2026-03-31" });
    expect(parseValue(field("date"), "4/10/2026")).toEqual({ value: "2026-10-04" });
    expect(parseValue(field("date"), "30-02-2026").error).toBeTruthy();
    expect(isoToDmy("2026-03-31")).toBe("31-03-2026");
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

describe("StaffError.fieldErrors (§29)", () => {
  it("shows each field in details.missing of a 400 as required, next to details.fields", () => {
    const e = new StaffError(400, "bad_request", "Missing", { missing: ["name.ml"], fields: { "name.en": "Too long." } });
    expect(e.fieldErrors).toEqual({ "name.ml": "This field is required.", "name.en": "Too long." });
  });
  it("gives each field of a list-shaped details.fields the message (422 needs_official_document)", () => {
    const e = new StaffError(422, "needs_official_document", "amount_paise need an official document", { fields: ["amount_paise"] });
    expect(e.fieldErrors).toEqual({ amount_paise: "amount_paise need an official document" });
  });
  it("ignores details.missing of a 409, which holds warning codes", () => {
    expect(new StaffError(409, "warnings_not_accepted", "", { missing: ["changes_verified"] }).fieldErrors).toEqual({});
  });
});

describe("offerTarget (§29 What to add next)", () => {
  const person = "pap-person:01a2931e";
  it("reads an add path: kind, parent, the parent field and the values left to prefill", () => {
    const t = offerTarget({
      action: "add_office_term",
      label: "Add the office term",
      method: "POST",
      path: `/staff/v1/records/${encodeURIComponent(person)}/add/office_term`,
      body: { source: { id: "a423e90c3767" }, values: { person_id: person, start_on: "2033-02-13" } },
    });
    expect(t).toEqual({ kind: "office_term", parent: person, field: "person_id", values: { start_on: "2033-02-13" }, source: "a423e90c3767", bulk: false });
  });
  it("reads the add-many paths", () => {
    const base = { action: "x", label: "x", method: "POST" };
    expect(offerTarget({ ...base, path: "/staff/v1/records/e%3A1/contests/all-seats" })).toMatchObject({ kind: "contest", parent: "e:1", field: "election_id", bulk: true });
    expect(offerTarget({ ...base, path: "/staff/v1/records/lb/wards/range" })).toMatchObject({ kind: "ward", parent: "lb", field: "local_body_id", bulk: true });
    expect(offerTarget({ ...base, path: "/staff/v1/something/else" })).toBeNull();
  });
});
