import type { PersonFund } from "./person.types";

/** The financial years present, oldest first (the year chips). */
export function fundYears(funds: PersonFund[]): number[] {
  return [...new Set(funds.map((item) => item.year))].sort((a, b) => a - b);
}

/** "2026-27" for the year starting in 2026. */
export function fundYearLabel(year: number): string {
  return `${year}-${String((year + 1) % 100).padStart(2, "0")}`;
}

/** The API's fund group of the MP Local Area Development Scheme. */
export const MP_FUND = "mp_fund";

function share(part: number | null, allocatedPaise: number | null): number | null {
  if (!allocatedPaise || part === null) return null;
  return Math.min(100, Math.max(0, (part / allocatedPaise) * 100));
}

/** How much of the allocation is sanctioned, 0 to 100, or null when either figure is missing. */
export function sanctionedShare({ allocatedPaise, sanctionedPaise }: PersonFund): number | null {
  return share(sanctionedPaise, allocatedPaise);
}

/**
 * The meter's fill, 0 to 100, or null: MPLADS fills by the share released (the Union releases it in instalments;
 * the Collector sanctions works, Figma 14d), every other fund by the share sanctioned (13d).
 */
export function meterShare(fund: PersonFund): number | null {
  return fund.fund.group === MP_FUND ? share(fund.releasedPaise, fund.allocatedPaise) : sanctionedShare(fund);
}
