import { LOK_SABHA_SUFFIX } from "@/lib/api/slugs";
import { localePath, type Lang } from "@/lib/i18n";
import type { PlaceKind, PlaceSummary } from "@/lib/mock-data.types";

/** The language-free path of a place's page, by its API slug: /place/ernakulam-lok-sabha, /place/kalamassery. */
export function placePath(place: Pick<PlaceSummary, "kind" | "slug">): string {
  const kind: PlaceKind = place.kind;
  return `/place/${place.slug}${kind === "lokSabha" ? LOK_SABHA_SUFFIX : ""}`;
}

/**
 * A link from the API view data, for a v6 page: place and ward pages open their v6 page in `lang`, and so do the person
 * pages (/mla/…, /mp/…, /mayor/…, /chairperson/…, /president/…, /councillor/…, /member/…, and anyone else's
 * /candidate/[API id]), and the record pages with a v6 twin (an API project, a source, a local body's funds: the
 * middleware's V6_RECORDS), a party's page and Browse; the Figma sample pages keep their v5 address, and in-page anchors stay as they are.
 */
export function v6Href(lang: Lang, href: string): string {
  if (/^\/((mla|mp|mayor|chairperson|president|councillor|member)\/|candidate\/[^/]+$)/.test(href)) return localePath(lang, href);
  if (/^\/(projects\/[^/?#]*(:|%3A)[^/?#]*|source\/[0-9a-f]{12}|places\/[^/?#]+\/funds)([?#]|$)/i.test(href)) return localePath(lang, href);
  if (/^\/(party\/[^/?#]+$|browse(\?|$))/.test(href)) return localePath(lang, href);
  const match = href.match(/^\/(places|wards)\/([^/?#]+)$/);
  if (!match) return href;
  return localePath(lang, `/${match[1] === "places" ? "place" : "ward"}/${match[2]}`);
}
