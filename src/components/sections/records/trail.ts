import type { Crumb } from "@/components/sections/places/places.types";
import { v6Href } from "@/lib/district";
import { localePath, t, type Lang } from "@/lib/i18n";
import type { RecordPerson } from "@/lib/api";
import { routes } from "@/lib/routes";

/** Kerala › the person's places › the person › …`more`: the trail of a person's record pages (16-18). */
export function personTrail(lang: Lang, person: RecordPerson, more: Crumb[]): Crumb[] {
  return [
    { label: t(lang, "district.kerala"), href: localePath(lang, "/") },
    ...person.parents.map((p) => ({ label: p.name[lang], href: v6Href(lang, p.href) })),
    { label: person.name[lang], href: localePath(lang, routes.person(person.id)) },
    ...more,
  ];
}

/** The way back from a person's "Still ripening" card: the person's page, by ID (a slug finds only people in office, #64). */
export function personLink(lang: Lang, person: RecordPerson) {
  return { label: `${person.name[lang]} ›`, href: localePath(lang, routes.person(person.id)) };
}
