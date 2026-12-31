import { describe, expect, it } from "vitest";
import { countedAt, groupProgress, shareText, stateChoices } from "./Dashboard";
import { endLabels, linePath, niceMax } from "./DashboardCharts";

describe("dashboard charts", () => {
  it("says when the figures were read, and says another time after a refresh (#233)", () => {
    const read = new Date(2026, 11, 31, 14, 5).getTime();
    expect(countedAt(read)).toMatch(/^Counted at 2:05\spm$/i);
    expect(countedAt(read + 60_000)).toMatch(/^Counted at 2:06\spm$/i);
  });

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

  it("adds a group's kinds together and puts the most work first, empty groups last", () => {
    const kind = (verified_values: number, unverified_values: number) => ({ kind: "x", label: "X", records: 1, withdrawn: 0, verified_values, unverified_values });
    const groups = groupProgress([
      { group: "Councils", kinds: [kind(0, 0)] },
      { group: "Funds", kinds: [kind(20, 0)] },
      { group: "Places", kinds: [kind(973, 141)] },
      { group: "People and offices", kinds: [kind(2000, 5496), kind(292, 0)] },
    ]);
    expect(groups.map((g) => g.name)).toEqual(["People and offices", "Places", "Funds", "Councils"]);
    expect(groups[0]).toMatchObject({ verified: 2292, waiting: 5496 });
    expect(groups.map((g) => shareText(g.share))).toEqual(["29.4%", "87.3%", "100%", "–"]);
  });

  it("never rounds the verified share up to 100% while a value waits", () => {
    expect(shareText(99.98)).toBe("99.9%");
    expect(shareText(100)).toBe("100%");
    expect(shareText(41.26)).toBe("41.3%");
    expect(shareText(null)).toBe("–");
  });

  it("offers the person's own states and Kerala", () => {
    const me = { roles: [{ role: "editor", state: "tn", district_id: null }, { role: "checker", state: null, district_id: null }] } as never;
    expect(stateChoices(me)).toEqual(["kl", "tn"]);
  });
});
