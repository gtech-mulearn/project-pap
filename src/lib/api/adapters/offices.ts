import type { ExecutiveLevel, Level, Office } from "../types";

/**
 * Which of a person's offices the site shows, and which one leads the page. Pure (no API calls), so it is unit-tested.
 * Seat offices (MP, MLA, local body head, ward member) have a place page; executive offices (Chief Minister,
 * Minister) have the state as their place. Any other level is skipped, never a crash, and logged once on the server.
 */

/** Seat levels, highest first: the primary office is the highest current one. */
export const SEAT_LEVELS: readonly Level[] = ["mp", "mla", "local_body_head", "ward_member"];

/** Executive levels, highest first. Listed in the Offices block, never the primary office. */
export const EXECUTIVE_LEVELS: readonly ExecutiveLevel[] = ["chief_minister", "minister"];

/** Order in the Offices block (after current before past): Chief Minister, Minister, then the seats. */
const DISPLAY_ORDER: readonly string[] = [...EXECUTIVE_LEVELS, ...SEAT_LEVELS];

export function isSeatLevel(level: string): level is Level {
  return (SEAT_LEVELS as readonly string[]).includes(level);
}

export function isExecutiveLevel(level: string): level is ExecutiveLevel {
  return (EXECUTIVE_LEVELS as readonly string[]).includes(level);
}

/** An office with a seat level (it has a place page). */
export type SeatOffice = Office & { level: Level };

export function isSeatOffice(o: Office): o is SeatOffice {
  return isSeatLevel(o.level);
}

/** Levels already logged, so each unknown level is reported once per server process. */
const warned = new Set<string>();

/** Offices with a level the site can show; any other level is skipped and logged once. */
export function knownOffices(offices: Office[]): Office[] {
  return offices.filter((o) => {
    if (isSeatLevel(o.level) || isExecutiveLevel(o.level)) return true;
    if (!warned.has(o.level)) {
      warned.add(o.level);
      console.warn(`[person] Office level "${o.level}" is not supported yet; such offices are skipped.`);
    }
    return false;
  });
}

/**
 * The office that leads the page (hero, chain, breadcrumb and links): the highest current seat office, else the
 * latest seat office. Executive offices are never primary, so an MLA who is also a Minister keeps the MLA seat.
 */
export function primaryOffice(offices: Office[]): SeatOffice | undefined {
  const seats = offices.filter(isSeatOffice);
  const rank = (o: SeatOffice) => SEAT_LEVELS.indexOf(o.level);
  const current = seats.filter((o) => o.is_current).sort((a, b) => rank(a) - rank(b));
  return current[0] ?? seats[0];
}

/** The Offices block: known offices, current before past, then by DISPLAY_ORDER (stable within a level). */
export function officesInOrder(offices: Office[]): Office[] {
  const rank = (o: Office) => DISPLAY_ORDER.indexOf(o.level);
  return knownOffices(offices).sort((a, b) => Number(b.is_current) - Number(a.is_current) || rank(a) - rank(b));
}
