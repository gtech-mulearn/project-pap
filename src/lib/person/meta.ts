import type { Metadata } from "next";
import { pick } from "@/lib/api/format";
import { t, type Lang, type MessageKey } from "@/lib/i18n";
import { describe, pageMeta } from "@/lib/page-meta";
import { routes, type PersonTabPath } from "@/lib/routes";
import { isLocalOffice, isWardOffice, officeDates } from "./office";
import type { PersonOverview } from "./person.types";

/** "MP · Ernakulam"; a ward number repeats in every local body, so a ward member's names theirs. */
export function officeLine(lang: Lang, { level, offices: [office], seat }: PersonOverview): string {
  return describe(pick(office?.role, lang), pick(office?.place, lang), isWardOffice(level) && pick(seat.name, lang));
}

/** Title, description and share card of a person's page and its tabs. A date nobody has checked yet is left out: there is no "?" here. */
export function personMeta(lang: Lang, person: PersonOverview, tab: PersonTabPath = "", tabName?: MessageKey): Metadata {
  const name = pick(person.name, lang) ?? "";
  const [office] = person.offices;
  return pageMeta({
    lang,
    path: routes.office(person.level, person.slug, tab),
    title: describe(tabName && t(lang, tabName), name),
    description: describe(
      tabName && t(lang, tabName),
      name,
      officeLine(lang, person),
      office && !person.awaiting?.term && officeDates(lang, office),
      !tab && !isLocalOffice(person.level) && t(lang, "meta.person"),
    ),
    photo: person.photo,
  });
}
