import { localePath, t, type Lang, type Localized } from "@/lib/i18n";
import { v6Href } from "@/lib/district";
import type { Election } from "@/lib/elections";
import { TERM_ELECTION, TERMS } from "@/lib/mock-data";
import type { TermGroup } from "@/lib/mock-data.types";
import { routes, withQuery } from "@/lib/routes";
import type { Crumb } from "./places.types";

/** The pilot district: every place the API serves lies in it. */
export const PILOT_DISTRICT = "ernakulam";

/**
 * Kerala › Ernakulam › …parents › this page.
 * shortcut: the district crumb is the pilot's, as the API has no district on a place; read it from the API once
 * places outside Ernakulam are served.
 */
export function placeTrail(lang: Lang, name: string, parents: { name: Localized; href: string }[] = []): Crumb[] {
  return [
    { label: t(lang, "district.kerala"), href: localePath(lang, "/") },
    { label: t(lang, `district.${PILOT_DISTRICT}.name`), href: localePath(lang, `/district/${PILOT_DISTRICT}`) },
    ...parents.map((parent) => ({ label: parent.name[lang], href: v6Href(lang, parent.href) })),
    { label: name },
  ];
}

/** The "Still ripening" card's way back: the pilot district's page. */
export function pilotLink(lang: Lang) {
  return {
    label: t(lang, "placePage.seeDistrict", { name: t(lang, `district.${PILOT_DISTRICT}.name`) }),
    href: localePath(lang, `/district/${PILOT_DISTRICT}`),
  };
}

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
