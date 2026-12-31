import { localePath, t, type Lang, type Localized } from "@/lib/i18n";
import { DISTRICTS } from "@/data/districts";
import type { PlaceDistrict } from "@/data/places";
import { PILOT_DISTRICT, v6Href } from "@/lib/district";
import type { Election } from "@/lib/elections";
import { TERM_ELECTION, TERMS } from "@/lib/mock-data";
import type { TermGroup } from "@/lib/mock-data.types";
import { routes, withQuery } from "@/lib/routes";
import type { Crumb, MiniHeroProps } from "./places.types";

/** The district's page; undefined when the site has none for it. */
const districtHref = (lang: Lang, district: PlaceDistrict | null | undefined) =>
  DISTRICTS.some(({ slug }) => slug === district?.slug) ? localePath(lang, `/district/${district!.slug}`) : undefined;

/** Kerala › the place's district › …parents › this page. A place in no one district (some Lok Sabha seats) leaves it out. */
export function placeTrail(lang: Lang, name: string, district: PlaceDistrict | null | undefined, parents: { name: Localized; href: string }[] = []): Crumb[] {
  return [
    { label: t(lang, "district.kerala"), href: localePath(lang, "/") },
    ...(district ? [{ label: district.name[lang], href: districtHref(lang, district) }] : []),
    ...parents.map((parent) => ({ label: parent.name[lang], href: v6Href(lang, parent.href) })),
    { label: name },
  ];
}

/** The "Still ripening" card's way back: the place's district, or the pilot's page when that has none. */
export function districtLink(lang: Lang, district: PlaceDistrict | null) {
  const href = districtHref(lang, district);
  return {
    label: t(lang, "placePage.seeDistrict", { name: href && district ? district.name[lang] : t(lang, `district.${PILOT_DISTRICT}.name`) }),
    href: href ?? localePath(lang, `/district/${PILOT_DISTRICT}`),
  };
}

/** A place page's picture: a place in Ernakulam has the district's nets, an assembly seat or a place elsewhere the palms. */
export const heroArt = (district: PlaceDistrict | null): MiniHeroProps["art"] => (district?.slug === PILOT_DISTRICT ? "nets" : "palm");

/** True when an API value is the adapters' "Not added yet" (nothing loaded, not zero). */
export function isNotAdded(value: Localized, notAdded: Localized): boolean {
  return value.en === notAdded.en;
}

/** `?election=` as a place page takes it: an earlier term its menu offers, else null (the current term). */
export function earlierTerm(election: Election | null): Election | null {
  return election && Object.values(TERM_ELECTION).includes(election.key) ? election : null;
}

/**
 * A place page's term menu (05t, 06t, 07t): its group's terms, newest first, the chosen one (`?election=`) selected;
 * the current term opens the page without `?election=`. `pill` is TermPill's props.
 */
export function termMenu(lang: Lang, group: TermGroup, slug: string, election: Election | null) {
  const terms = TERMS.filter((term) => term.group === group);
  const chosen = terms.find((term) => !!election && TERM_ELECTION[term.id] === election.key) ?? terms.find((term) => term.current)!;
  const page = localePath(lang, routes.place(slug));
  return {
    chosen: chosen.id,
    pill: {
      term: t(lang, `term.${chosen.id}.long`),
      options: terms.map((term) => {
        const key = TERM_ELECTION[term.id];
        return {
          id: term.id,
          label: t(lang, `term.${term.id}.long`),
          selected: term === chosen,
          href: term.current ? page : key ? withQuery(page, { election: key }) : undefined,
        };
      }),
    },
  };
}
