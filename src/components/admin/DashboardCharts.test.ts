import { describe, expect, it } from "vitest";
import { stateChoices, verificationRow } from "./Dashboard";
import { endLabels, linePath, niceMax } from "./DashboardCharts";

describe("dashboard charts", () => {
  it("rounds an axis top up to 1, 2 or 5 times a power of ten", () => {
    expect(niceMax(0)).toBe(1);
    expect(niceMax(7)).toBe(10);
    expect(niceMax(130)).toBe(200);
    expect(niceMax(4902)).toBe(5000);
    expect(niceMax(500)).toBe(500);
  });

  it("draws a line across the width, scaled to the top", () => {
    expect(linePath([0, 5, 10], 100, 50, 10)).toBe("M0.0 50.0L50.0 25.0L100.0 0.0");
    expect(linePath([3], 100, 50, 10)).toBe("M0.0 35.0");
  });

  it("keeps line-end labels apart", () => {
    expect(endLabels([{ name: "Verified", y: 100 }, { name: "Changed", y: 95 }])).toEqual([
      { name: "Changed", y: 95 },
      { name: "Verified", y: 109 },
    ]);
  });

  it("links a kind's bar to its table, the ? part filtered to waiting (a real overview row)", () => {
    const row = verificationRow({ kind: "person", label: "Person", records: 1035, withdrawn: 0, verified_values: 0, unverified_values: 2347 }, "kl");
    expect(row.note).toBe("0 of 2,347 verified");
    expect(row.href).toBe("/admin?kind=person&state=kl");
    expect(row.segments[1]).toMatchObject({ value: 2347, href: "/admin?kind=person&state=kl&unverified=true" });
    expect(verificationRow({ kind: "x", label: "X", records: 0, withdrawn: 0, verified_values: 0, unverified_values: 0 }, "").note).toBe("No values yet");
  });

  it("offers the person's own states and Kerala", () => {
    const me = { roles: [{ role: "editor", state: "tn", district_id: null }, { role: "checker", state: null, district_id: null }] } as never;
    expect(stateChoices(me)).toEqual(["kl", "tn"]);
  });
});
