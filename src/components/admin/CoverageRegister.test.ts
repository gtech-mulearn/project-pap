import { describe, expect, it } from "vitest";
import { coverageCsv } from "./CoverageRegister";

const datasets = [
  { code: "works", label: "Works" },
  { code: "ward_maps", label: "Ward maps" },
];
const cell = (code: string | null, label: string | null, from: string | null = null) => ({
  state: code && label ? { code, label } : null,
  inherited: !!from,
  inherited_from: from ? { id: "pap-place:x", label: from } : null,
  last_checked_on: null,
  holds: null,
});

describe("coverageCsv", () => {
  it("writes one row per place, the state words per dataset, and where an inherited state comes from", () => {
    const csv = coverageCsv(datasets, [
      {
        id: "pap-local_body:1",
        label: "Kochi Corporation",
        level: { code: "local_body", label: "Local body" },
        cells: { works: cell("available", "Available"), ward_maps: cell("requested", "Requested by RTI", "Ernakulam") },
      },
      { id: "pap-local_body:2", label: "Aluva", level: { code: "local_body", label: "Local body" }, cells: {} },
    ]);
    expect(csv.split("\r\n")).toEqual([
      "Place,Place ID,Kind of place,Works,Ward maps",
      "Kochi Corporation,pap-local_body:1,Local body,Available,Requested by RTI (from Ernakulam)",
      "Aluva,pap-local_body:2,Local body,Not recorded,Not recorded",
      "",
    ]);
  });

  it("quotes commas and quotes, and keeps a leading = + - @ from running as a formula", () => {
    const csv = coverageCsv([datasets[0]], [
      { id: "a", label: 'Kottayam, "East"', level: { code: "x", label: "X" }, cells: {} },
      { id: "b", label: "=HYPERLINK(1)", level: { code: "x", label: "X" }, cells: {} },
    ]);
    const lines = csv.split("\r\n");
    expect(lines[1]).toBe('"Kottayam, ""East""",a,X,Not recorded');
    expect(lines[2]).toBe("'=HYPERLINK(1),b,X,Not recorded");
  });
});
