/** Length of an Assembly or Lok Sabha term in years: a house elected in 2021 sits 2021–2026. */
export const TERM_LENGTH_YEARS = 5;

/**
 * A term as a range ("2026–2031"): by default the house elected in `start`, election year to election year +
 * TERM_LENGTH_YEARS. Pass `end` when the real end is known (a council term "2025-2030", an `end_on` date).
 * The site's one term format: en dash, same digits in English and Malayalam.
 */
export function termRange(start: number, end: number = start + TERM_LENGTH_YEARS): string {
  return `${start}–${end}`;
}
