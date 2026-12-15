import { notFound, permanentRedirect } from "next/navigation";
import { isLang, localePath } from "@/lib/i18n";
import { routes, type Office, type PersonTabPath } from "@/lib/routes";
import { prefetchPersonOverview } from "./queries";

/** The route params of a v6 person page: /[lang]/[office]/[slug]/…. */
export type OfficePageParams = { lang: string; office: string; slug: string };

export function isOffice(value: string): value is Office {
  return value === "mla" || value === "mp";
}

/**
 * The person of an /mla/[slug] or /mp/[slug] page, with the query client that read them. Not found for an unknown
 * language, office or person; a person opened under the other office moves to theirs (/mla/hibi-eden → /mp/hibi-eden).
 */
export async function loadOfficePage({ lang, office, slug }: OfficePageParams, tab: PersonTabPath) {
  if (!isLang(lang) || !isOffice(office)) notFound();
  const { queryClient, person } = await prefetchPersonOverview(slug);
  if (!person) notFound();
  if (person.level !== office) permanentRedirect(localePath(lang, routes.office(person.level, slug, tab)));
  return { lang, queryClient, person };
}
