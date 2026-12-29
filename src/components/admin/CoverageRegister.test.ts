import { describe, expect, it } from "vitest";
import { coverageCsv, placeRows, stateCounts } from "./CoverageRegister";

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

describe("stateCounts", () => {
  it("counts a place's datasets by state, with nothing recorded last", () => {
    const cells = { a: cell(null, null), b: cell("available", "Available"), c: cell("available", "Available", "Ernakulam"), d: cell("requested", "Requested by RTI") };
    expect(stateCounts(cells).map((s) => [s.code, s.count])).toEqual([["available", 2], ["requested", 1], ["", 1]]);
  });
});

describe("placeRows", () => {
  const current = { code: "current", label: "Current" };
  const entry = (period: { code: string; label: string }, code: string) => ({ period, state: { code, label: code }, last_checked_on: null, source: null, rti_request: null });
  it("shows the chosen period's entry, else the state from a place around it, and names other periods", () => {
    const old = { code: "2025-30", label: "2025-30" };
    const rows = placeRows({
      place: { id: "x", label: "X" },
      period: current,
      datasets: [
        { dataset: datasets[0], entries: [entry(old, "partial"), entry(current, "available")], inherited: null },
        { dataset: datasets[1], entries: [entry(old, "missing")], inherited: { state: { code: "requested", label: "Requested by RTI" }, inherited_from: { id: "d", label: "Ernakulam" } } },
      ],
    });
    expect(rows.map((r) => [r.state?.code, r.from, r.others.length])).toEqual([["available", null, 1], ["requested", "Ernakulam", 1]]);
  });
});
