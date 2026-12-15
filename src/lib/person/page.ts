import { notFound, permanentRedirect } from "next/navigation";
import { isLang, localePath } from "@/lib/i18n";
import { routes, type PersonTabPath } from "@/lib/routes";
import { isLocalOffice, isOffice } from "./office";
import { prefetchPersonOverview } from "./queries";

export { isLocalHead, isLocalOffice, isOffice, isWardOffice, LOCAL_HEADS, WARD_OFFICES } from "./office";

/** The route params of a v6 person page: /[lang]/[office]/[slug]/…. */
export type OfficePageParams = { lang: string; office: string; slug: string };

/**
 * The person of an /mla, /mp, /mayor, /chairperson, /president, /councillor or /member/[slug] page, with the query
 * client that read them. Not found for an unknown language, office or person, and for a tab of a local body office
 * (their page has none); a
 * person opened under another office moves to theirs (/mla/hibi-eden → /mp/hibi-eden).
 */
export async function loadOfficePage({ lang, office, slug }: OfficePageParams, tab: PersonTabPath) {
  if (!isLang(lang) || !isOffice(office) || (isLocalOffice(office) && tab !== "")) notFound();
  const { queryClient, person } = await prefetchPersonOverview(slug);
  if (!person || (isLocalOffice(person.level) && tab !== "")) notFound();
  if (person.level !== office) permanentRedirect(localePath(lang, routes.office(person.level, slug, tab)));
  return { lang, queryClient, person };
}
