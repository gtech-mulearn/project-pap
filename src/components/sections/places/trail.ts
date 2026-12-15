import { localePath, t, type Lang, type Localized } from "@/lib/i18n";
import { v6Href } from "@/lib/district";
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
