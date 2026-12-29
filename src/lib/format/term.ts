/** Length of an Assembly or Lok Sabha term in years, for the API's people filter only (`tenure`): never a shown end year. */
export const TERM_LENGTH_YEARS = 5;

/**
 * A term as a range ("2025–2030"), from an end year the API sent (a council term "2025-2030", an `end_on` date), or
 * one year ("2021") when it began and ended in it. En dash, same digits in English and Malayalam.
 */
export function termRange(start: number, end: number): string {
  return start === end ? String(start) : `${start}–${end}`;
}
