import type { PersonFund } from "./person.types";

/** The financial years present, oldest first (the year chips). */
export function fundYears(funds: PersonFund[]): number[] {
  return [...new Set(funds.map((item) => item.year))].sort((a, b) => a - b);
}

/** "2026-27" for the year starting in 2026. */
export function fundYearLabel(year: number): string {
  return `${year}-${String((year + 1) % 100).padStart(2, "0")}`;
}

/** How much of the allocation is sanctioned, 0 to 100, or null when either figure is missing. */
export function sanctionedShare({ allocatedPaise, sanctionedPaise }: PersonFund): number | null {
  if (!allocatedPaise || sanctionedPaise === null) return null;
  return Math.min(100, Math.max(0, (sanctionedPaise / allocatedPaise) * 100));
}
