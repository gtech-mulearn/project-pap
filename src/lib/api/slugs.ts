/**
 * Site URLs for API records. Pure functions (no requests), so adapters and pages can share them.
 *
 * - Lok Sabha constituencies get a "-lok-sabha" suffix: the API gives Ernakulam Lok Sabha (pc:12) and Ernakulam
 *   assembly constituency (ac:82) the same slug "ernakulam", so the Lok Sabha page is
 *   /place/ernakulam-lok-sabha.
 * - Ward slugs on the API ("ward-12") repeat in every local body, so a ward's URL is "<local body slug>-ward-<number>".
 * - People are addressed by their API ID (pap-person:…): two different person records can share a slug.
 */
import type { PlaceListItem } from "./types";

export const LOK_SABHA_SUFFIX = "-lok-sabha";
const WARD_SEPARATOR = "-ward-";

export function placeSlug(item: Pick<PlaceListItem, "type" | "slug">): string {
  return item.type === "lok_sabha_constituency" ? `${item.slug}${LOK_SABHA_SUFFIX}` : item.slug;
}

export function wardSlug(localBodySlug: string, number: number): string {
  return `${localBodySlug}${WARD_SEPARATOR}${number}`;
}

/** "kalamassery-municipality-ward-12" → { localBodySlug: "kalamassery-municipality", number: 12 }. */
export function parseWardSlug(slug: string): { localBodySlug: string; number: number } | null {
  const at = slug.lastIndexOf(WARD_SEPARATOR);
  if (at <= 0) return null;
  const number = Number(slug.slice(at + WARD_SEPARATOR.length));
  if (!Number.isInteger(number) || number < 1) return null;
  return { localBodySlug: slug.slice(0, at), number };
}

/** A person's API ID ("pap-person:01a2…"), as used in /candidate/[slug]. */
export function isApiPersonId(slug: string): boolean {
  return slug.startsWith("pap-person:");
}

/** A source record's 12-character hash, as used in /source/[id]. */
export function isSourceHash(id: string): boolean {
  return /^[0-9a-f]{12}$/.test(id);
}
