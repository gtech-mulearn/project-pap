import { pick } from "@/lib/api/format";
import { t, type Lang } from "@/lib/i18n";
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

/** The fund's name as the Funds tab shows it: the MP fund by its short name. */
export function fundName({ fund }: PersonFund, lang: Lang): string {
  return fund.group === MP_FUND ? t(lang, "person.mplads") : (pick(fund.name, lang) ?? "");
}

/** Newest statement first: by financial year, then by `asOf` (a missing date sorts last within a year). */
const newestFirst = (a: PersonFund, b: PersonFund) =>
  b.year - a.year || (b.asOf ?? "").localeCompare(a.asOf ?? "");

/**
 * An MP's MPLADS statements for the Funds tab (14d). Its allocation is a running total for the term, so it is never
 * added up or split by year: `current` is the newest statement the API marks latest, `earlier` every other one,
 * newest first. Other fund groups are not read here.
 */
export function mpFundStatements(funds: PersonFund[]): { current: PersonFund | null; earlier: PersonFund[] } {
  const statements = funds.filter((item) => item.fund.group === MP_FUND).sort(newestFirst);
  const current = statements.find((item) => item.isLatest !== false) ?? null;
  return { current, earlier: statements.filter((item) => item !== current) };
}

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
