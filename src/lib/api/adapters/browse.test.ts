import { describe, expect, it } from "vitest";
import type { Funds } from "../types";
import { mpFundAsOf, yearAllocation } from "./browse";

type Position = Funds["positions"][number];

/** A fund statement as GET /funds returns it (only the fields yearAllocation reads matter). */
function position(paise: number | null, opts: { latest?: boolean; year?: number; asOf?: string; fund?: string } = {}): Position {
  return {
    id: `pos:${opts.fund ?? "mplads"}@${opts.year ?? 2026}/${opts.asOf ?? "2026-12-12"}`,
    financial_year_start: opts.year ?? 2026,
    as_of: opts.asOf ?? "2026-12-12",
    is_latest: opts.latest ?? true,
    fund: { id: opts.fund ?? "pap-scheme:in/mplads", group: "mp_fund", name: { en: "MPLADS" } },
    allocated_paise: paise === null ? null : ({ value: paise } as Position["allocated_paise"]),
    sanctioned_paise: null,
    released_paise: null,
    spent_paise: null,
  };
}

const funds = (positions: Position[], coverage: Funds["coverage"]["funds"] = "available"): Funds =>
  ({ coverage: { funds: coverage }, place: { id: "pc:12" }, positions }) as Funds;

describe("yearAllocation", () => {
  it("counts only the newest statement when a fund has two for the same year (#36)", () => {
    const older = position(16_217_726_000, { latest: false, asOf: "2026-12-04" });
    const newer = position(16_545_431_200, { latest: true, asOf: "2026-12-12" });
    expect(yearAllocation(funds([newer, older]))).toBe(16_545_431_200);
    expect(yearAllocation(funds([older, newer]))).toBe(16_545_431_200);
  });

  it("still adds the newest statements of different funds", () => {
    const mp = position(100, { fund: "pap-scheme:in/mplads" });
    const other = position(50, { fund: "pap-scheme:kl/sdf" });
    expect(yearAllocation(funds([mp, other]))).toBe(150);
  });

  it("never adds an MP fund across financial years: its figure is a running total for the term", () => {
    const fy2026 = position(16_545_431_200, { year: 2026, asOf: "2026-12-12" });
    const fy2027 = position(20_000_000_000, { year: 2027, asOf: "2027-05-02" });
    expect(yearAllocation(funds([fy2026, fy2027]))).toBe(20_000_000_000);
    expect(yearAllocation(funds([fy2027, fy2026]))).toBe(20_000_000_000);
  });

  it("uses the latest financial year among the newest statements", () => {
    expect(yearAllocation(funds([position(100, { year: 2025 }), position(300, { year: 2026 })]))).toBe(300);
  });

  it("is notAdded when funds are not available, no statement is the newest, or an amount is missing", () => {
    expect(yearAllocation(funds([position(100)], "not_added" as Funds["coverage"]["funds"]))).toBe("notAdded");
    expect(yearAllocation(funds([position(100, { latest: false })]))).toBe("notAdded");
    expect(yearAllocation(funds([]))).toBe("notAdded");
    expect(yearAllocation(funds([position(null)]))).toBe("notAdded");
  });
});

describe("mpFundAsOf", () => {
  it("gives the counted MP fund statement's date", () => {
    const older = position(16_217_726_000, { latest: false, asOf: "2026-12-04" });
    const newer = position(16_545_431_200, { asOf: "2026-12-12" });
    expect(mpFundAsOf(funds([older, newer]))).toBe("2026-12-12");
    expect(mpFundAsOf(funds([newer, position(20_000_000_000, { year: 2027, asOf: "2027-05-02" })]))).toBe("2027-05-02");
  });

  it("gives no date when a counted fund is not an MP fund, or nothing is counted", () => {
    const other = { ...position(50, { fund: "pap-scheme:kl/sdf" }), fund: { id: "pap-scheme:kl/sdf", group: "mla_fund", name: { en: "SDF" } } };
    expect(mpFundAsOf(funds([position(100), other]))).toBeUndefined();
    expect(mpFundAsOf(funds([{ ...position(100), as_of: null }]))).toBeUndefined();
    expect(mpFundAsOf(funds([position(100)], "not_added_yet"))).toBeUndefined();
  });
});
