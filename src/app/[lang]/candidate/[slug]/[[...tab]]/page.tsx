import { notFound, permanentRedirect } from "next/navigation";
import { isLang, localePath } from "@/lib/i18n";
import { isOffice } from "@/lib/person/page";
import { findOfficeByKey } from "@/lib/person/person";
import { routes, type PersonTabPath } from "@/lib/routes";

type Params = Promise<{ lang: string; slug: string; tab?: string[] }>;

const TABS: readonly PersonTabPath[] = ["", "/position", "/manifesto", "/projects", "/funds", "/sources", "/questions"];

/** ISR, like the person pages: the redirect is worked out on the first visit, then refreshed at most once a minute. */
export const revalidate = 60;

export function generateStaticParams() {
  return [];
}

/**
 * The old address of a sitting MLA's or MP's v6 page, /candidate/[slug or API id]/[tab], moved for good to
 * /mla/[slug]/[tab] or /mp/[slug]/[tab]. Anyone else is not found (their v5 sub-pages never reach here: middleware).
 */
export default async function CandidateRedirect({ params }: { params: Params }) {
  const { lang, slug, tab = [] } = await params;
  const path = tab.map((part) => `/${part}`).join("") as PersonTabPath;
  if (!isLang(lang) || !TABS.includes(path)) notFound();
  const office = await findOfficeByKey(decodeURIComponent(slug));
  if (!office?.person.slug || !isOffice(office.level)) notFound();
  permanentRedirect(localePath(lang, routes.office(office.level, office.person.slug, path)));
}
