import { LOK_SABHA_SUFFIX } from "@/lib/api/slugs";
import { localePath, type Lang } from "@/lib/i18n";
import type { PlaceKind, PlaceSummary } from "@/lib/mock-data.types";

/** The pilot district: every place the API serves lies in it. */
export const PILOT_DISTRICT = "ernakulam";

/** The language-free path of a place's page, by its API slug: /place/ernakulam-lok-sabha, /place/kalamassery. */
export function placePath(place: Pick<PlaceSummary, "kind" | "slug">): string {
  const kind: PlaceKind = place.kind;
  return `/place/${place.slug}${kind === "lokSabha" ? LOK_SABHA_SUFFIX : ""}`;
}

/** A link from the API view data, in `lang`; an in-page anchor stays as it is. */
export function v6Href(lang: Lang, href: string): string {
  return href.startsWith("#") ? href : localePath(lang, href);
}
