/**
 * Site URLs for API records. Pure functions (no requests), so adapters and pages can share them.
 *
 * - Lok Sabha constituencies get a "-lok-sabha" suffix: the API gives Ernakulam Lok Sabha (pc:12) and Ernakulam
 *   assembly constituency (ac:82) the same slug "ernakulam", so the Lok Sabha page is
 *   /place/ernakulam-lok-sabha.
 * - Ward slugs on the API ("ward-12") repeat in every local body, and each delimitation numbers its wards again (#58), so a
 *   ward's URL is "<local body slug>-<delimitation year>-ward-<number>".
 * - People are addressed by their API ID (pap-person:…): two different person records can share a slug.
 */
import type { PlaceListItem } from "./types";

export const LOK_SABHA_SUFFIX = "-lok-sabha";

export function placeSlug(item: Pick<PlaceListItem, "type" | "slug">): string {
  return item.type === "lok_sabha_constituency" ? `${item.slug}${LOK_SABHA_SUFFIX}` : item.slug;
}

/** The API's own slug of a /place/[slug] address, for GET /places?slug=. */
export function apiPlaceSlug(slug: string): string {
  return slug.endsWith(LOK_SABHA_SUFFIX) ? slug.slice(0, -LOK_SABHA_SUFFIX.length) : slug;
}

/** The place a /place/[slug] address names, among those the API has with that slug. */
export function placeForSlug<T extends Pick<PlaceListItem, "type">>(slug: string, places: T[]): T | undefined {
  const of = (type: PlaceListItem["type"]) => places.find((p) => p.type === type);
  return slug.endsWith(LOK_SABHA_SUFFIX) ? of("lok_sabha_constituency") : (of("assembly_constituency") ?? of("local_body"));
}

/** A ward ID's delimitation year and number: ".../delimitation:2025/ward:12" → { year: 2025, number: 12 }. */
function wardKey(id: string): { year: number; number: number } | null {
  const m = /\/delimitation:(\d{4})\/ward:([1-9]\d*)$/.exec(id);
  return m && { year: Number(m[1]), number: Number(m[2]) };
}

/** A ward's URL slug, from its local body's slug and its own ID; null when the ID gives no year or number. */
export function wardSlug(localBodySlug: string, wardId: string): string | null {
  const key = wardKey(wardId);
  return key && `${localBodySlug}-${key.year}-ward-${key.number}`;
}

/**
 * "kalamassery-municipality-2025-ward-12" → { localBodySlug: "kalamassery-municipality", year: 2025, number: 12 }.
 * The year is null in the addresses used before #58 ("kalamassery-municipality-ward-12").
 */
export function parseWardSlug(slug: string): { localBodySlug: string; year: number | null; number: number } | null {
  const m = /^(.+?)(?:-(\d{4}))?-ward-([1-9]\d*)$/.exec(slug);
  return m && { localBodySlug: m[1], year: m[2] ? Number(m[2]) : null, number: Number(m[3]) };
}

/** A local body's wards in its newest delimitation. */
export function currentWards<T extends { id: string }>(wards: T[]): T[] {
  const newest = Math.max(...wards.map((w) => wardKey(w.id)?.year ?? 0));
  return wards.filter((w) => wardKey(w.id)?.year === newest);
}

/** The ward with this number in this delimitation year, or in the newest one when the address has no year. */
export function findWard<T extends { id: string }>(wards: T[], { year, number }: { year: number | null; number: number }): T | undefined {
  return (year === null ? currentWards(wards) : wards).find((w) => {
    const key = wardKey(w.id);
    return key?.number === number && (year === null || key.year === year);
  });
}

/** A person's API ID ("pap-person:01a2…"), as used in /candidate/[slug]. */
export function isApiPersonId(slug: string): boolean {
  return slug.startsWith("pap-person:");
}

/** A source record's 12-character hash, as used in /source/[id]. */
export function isSourceHash(id: string): boolean {
  return /^[0-9a-f]{12}$/.test(id);
}
