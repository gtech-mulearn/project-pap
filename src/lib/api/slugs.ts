/**
 * Site URLs for API records. Pure functions (no requests), so adapters and pages can share them.
 *
 * - Lok Sabha constituencies get a "-lok-sabha" suffix: the API gives Ernakulam Lok Sabha (pc:12) and Ernakulam
 *   assembly constituency (ac:82) the same slug "ernakulam", and /places/ernakulam-lok-sabha was already the site's
 *   URL for the Lok Sabha page.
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

/**
 * Ward URLs used before the API (Figma's sample ward). They redirect to the ward's real URL, so old links keep
 * working; the ward itself is read from the API.
 */
export const LEGACY_WARD_SLUGS: Record<string, string> = {
  "ward-12": wardSlug("kalamassery-municipality", 12),
};

/** A person's API ID ("pap-person:01a2…"), as used in /candidate/[slug]. Mock people use short slugs ("mla"). */
export function isApiPersonId(slug: string): boolean {
  return slug.startsWith("pap-person:");
}

/** A source record's 12-character hash, as used in /source/[id]. Mock records use readable IDs. */
export function isSourceHash(id: string): boolean {
  return /^[0-9a-f]{12}$/.test(id);
}
