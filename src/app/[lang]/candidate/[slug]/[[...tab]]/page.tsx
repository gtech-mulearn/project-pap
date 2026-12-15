import { notFound, permanentRedirect } from "next/navigation";
import { PlaceError } from "@/components/sections/places";
import { ManifestoView } from "@/components/sections/records";
import { previewManifesto } from "@/data/records-preview";
import { loadManifesto, type LiveManifesto } from "@/lib/api";
import { isApiPersonId } from "@/lib/api/slugs";
import { isLang, localePath } from "@/lib/i18n";
import { isLocalOffice } from "@/lib/person/office";
import { findOfficeByKey, officeOf } from "@/lib/person/person";
import { routes, type PersonTabPath } from "@/lib/routes";

type Params = Promise<{ lang: string; slug: string; tab?: string[] }>;
type Search = Promise<{ year?: string }>;

const TABS: readonly PersonTabPath[] = ["", "/position", "/manifesto", "/projects", "/funds", "/sources", "/questions"];

/** ISR, like the person pages: the redirect is worked out on the first visit, then refreshed at most once a minute. */
export const revalidate = 60;

export function generateStaticParams() {
  return [];
}

/**
 * The old address of a sitting MLA's or MP's v6 page, /candidate/[slug or API id]/[tab], moved for good to
 * /mla/[slug]/[tab] or /mp/[slug]/[tab]; a local body office's /candidate/[slug or API id] to /mayor, /chairperson,
 * /president, /councillor or /member/[slug]. Anyone else is not found (their v5 sub-pages never reach here: middleware),
 * except at /manifesto: V6 Records · 17 Manifesto for anyone else with an API ID (GET /promises?person=), and in
 * `npm run dev` only the Figma sample manifesto (/candidate/mla/manifesto, ?year=2021): data/records-preview.ts.
 */
export default async function CandidateRedirect({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { lang, slug, tab = [] } = await params;
  const path = tab.map((part) => `/${part}`).join("") as PersonTabPath;
  if (!isLang(lang) || !TABS.includes(path)) notFound();
  const id = decodeURIComponent(slug);
  const office = await findOfficeByKey(id);
  const level = office && officeOf(office);
  // A local body office's page has no tabs: their old tab addresses fall through to not found (or the manifesto).
  if (office?.person.slug && level && !(isLocalOffice(level) && path !== "")) {
    permanentRedirect(localePath(lang, routes.office(level, office.person.slug, path)));
  }
  if (path !== "/manifesto") notFound();

  // searchParams is read in development only, so production pages stay ISR.
  let manifesto: LiveManifesto | null =
    process.env.NODE_ENV === "development" ? previewManifesto(id, (await searchParams).year) : null;
  if (!manifesto && isApiPersonId(id)) {
    try {
      manifesto = await loadManifesto(id);
    } catch (error) {
      return <PlaceError lang={lang} error={error} retryHref={localePath(lang, routes.manifesto(id))} />;
    }
  }
  if (!manifesto) notFound();
  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <ManifestoView lang={lang} manifesto={manifesto} />
    </main>
  );
}
