import { describe, expect, it } from "vitest";
import { fundYearLabel, fundYears, meterShare, sanctionedShare } from "./fund-summary";
import type { PersonFund } from "./person.types";

const fund = (year: number, allocatedPaise: number | null, sanctionedPaise: number | null): PersonFund => ({
  id: `${year}`,
  year,
  fund: { id: "adf", group: "mla", name: { en: "Asset development fund" } },
  allocatedPaise,
  sanctionedPaise,
  releasedPaise: null,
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
