import { describe, expect, it } from "vitest";
import { fundYearLabel, fundYears, meterShare, mpFundStatements, sanctionedShare } from "./fund-summary";
import type { PersonFund } from "./person.types";

const fund = (year: number, allocatedPaise: number | null, sanctionedPaise: number | null): PersonFund => ({
  id: `${year}`,
  year,
  fund: { id: "adf", group: "mla", name: { en: "Asset development fund" } },
  allocatedPaise,
  sanctionedPaise,
  releasedPaise: null,
  amounts: [],
});

describe("fund summary", () => {
  it("lists each financial year once, oldest first", () => {
    expect(fundYears([fund(2026, 1, 1), fund(2024, 1, 1), fund(2026, 1, 1)])).toEqual([2024, 2026]);
  });

  it("labels a financial year by its two calendar years", () => {
    expect(fundYearLabel(2026)).toBe("2026-27");
    expect(fundYearLabel(2099)).toBe("2099-00");
  });

  it("gives the sanctioned share of the allocation, capped at 100, or null when a figure is missing", () => {
    expect(sanctionedShare(fund(2026, 500, 420))).toBe(84);
    expect(sanctionedShare(fund(2026, 500, 900))).toBe(100);
    expect(sanctionedShare(fund(2026, null, 420))).toBeNull();
    expect(sanctionedShare(fund(2026, 0, 0))).toBeNull();
    expect(sanctionedShare(fund(2026, 500, null))).toBeNull();
  });

  it("fills an MPLADS meter by the share released and any other fund by the share sanctioned", () => {
    const mplads: PersonFund = {
      ...fund(2026, 500, 100),
      fund: { id: "pap-scheme:in/mplads", group: "mp_fund", name: { en: "MPLADS" } },
      releasedPaise: 250,
    };
    expect(meterShare(mplads)).toBe(50);
    expect(meterShare({ ...mplads, releasedPaise: null })).toBeNull();
    expect(meterShare(fund(2026, 500, 420))).toBe(84);
  });
});

/** An MPLADS statement: a running total for the term as of its date. */
const mplads = (id: string, year: number, asOf: string, allocatedPaise: number, isLatest = true): PersonFund => ({
  id,
  year,
  fund: { id: "pap-scheme:in/mplads", group: "mp_fund", name: { en: "MPLADS" } },
  allocatedPaise,
  sanctionedPaise: null,
  releasedPaise: null,
  amounts: [],
  asOf,
  isLatest,
});

describe("mpFundStatements", () => {
  it("keeps one current statement when a year has two: the latest, newest one (#37)", () => {
    const older = mplads("4dec", 2026, "2026-12-04", 14_700_000_000, false);
    const newer = mplads("12dec", 2026, "2026-12-12", 14_952_977_400);
    const { current, earlier } = mpFundStatements([older, newer]);
    expect(current?.id).toBe("12dec");
    expect(current?.allocatedPaise).toBe(14_952_977_400);
    expect(earlier.map((item) => item.id)).toEqual(["4dec"]);
  });

  it("takes the newer year's statement across years and never adds them up", () => {
    const fy2026 = mplads("fy26", 2026, "2026-12-12", 16_545_431_200);
    const fy2027 = mplads("fy27", 2027, "2027-05-02", 20_000_000_000);
    const { current, earlier } = mpFundStatements([fy2026, fy2027]);
    expect(current?.id).toBe("fy27");
    expect(current?.allocatedPaise).toBe(20_000_000_000);
    expect(earlier.map((item) => item.id)).toEqual(["fy26"]);
  });

  it("puts a newer financial year first even when its statement has no date", () => {
    const fy2026 = mplads("fy26", 2026, "2026-12-12", 16_545_431_200);
    const fy2027 = { ...mplads("fy27", 2027, "", 20_000_000_000), asOf: null };
    const { current, earlier } = mpFundStatements([fy2026, fy2027]);
    expect(current?.id).toBe("fy27");
    expect(earlier.map((item) => item.id)).toEqual(["fy26"]);
  });

  it("reads only the MP fund, and has no current statement when none is marked latest", () => {
    expect(mpFundStatements([fund(2026, 500, 420)])).toEqual({ current: null, earlier: [] });
    const { current, earlier } = mpFundStatements([mplads("old", 2026, "2026-12-04", 1, false)]);
    expect(current).toBeNull();
    expect(earlier).toHaveLength(1);
  });
});
