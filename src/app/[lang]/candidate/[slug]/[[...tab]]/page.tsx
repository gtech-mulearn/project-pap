import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { CandidateView } from "@/components/sections/people";
import { PlaceError } from "@/components/sections/places";
import { ManifestoView } from "@/components/sections/records";
import { previewManifesto } from "@/data/records-preview";
import { loadManifesto, type LiveManifesto } from "@/lib/api";
import { loadPerson, type LivePerson } from "@/lib/api/adapters/person";
import { sharedPersonSlugs } from "@/lib/api/services";
import { isApiPersonId } from "@/lib/api/slugs";
import { isLang, localePath, t } from "@/lib/i18n";
import { isLocalOffice } from "@/lib/person/office";
import { findOfficeByKey, officeOf } from "@/lib/person/person";
import { routes, type PersonTabPath } from "@/lib/routes";

type Params = Promise<{ lang: string; slug: string; tab?: string[] }>;
type Search = Promise<{ year?: string }>;

const TABS: readonly PersonTabPath[] = ["", "/position", "/manifesto", "/projects", "/funds", "/sources", "/questions"];

/** API answers are cached for a minute (the manifesto's ?year= makes the page render per request). */
export const revalidate = 60;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug, tab = [] } = await params;
  const id = decodeURIComponent(slug);
  if (!isLang(lang) || tab.length > 0 || !isApiPersonId(id)) return {};
  const person = await loadPerson(id).catch(() => null);
  return person ? { title: `${person.name[lang]} · ${t(lang, "site.name")}` } : {};
}

/**
 * The old address of a sitting MLA's or MP's v6 page, /candidate/[slug or API id]/[tab], moved for good to
 * /mla/[slug]/[tab] or /mp/[slug]/[tab]; a local body office's /candidate/[slug or API id] to /mayor, /chairperson,
 * /president, /councillor or /member/[slug] (their API id when that slug is shared). Anyone else with an API ID
 * (a former representative, a candidate) has their v6 page here: CandidateView. Anyone else is not found (their v5 sub-pages never reach here: middleware),
 * except at /manifesto: V6 Records · 17 Manifesto for anyone else with an API ID (GET /promises?person=), and in
 * `npm run dev` only the Figma sample manifesto (/candidate/mla/manifesto, ?year=2021): data/records-preview.ts.
 */
export default async function CandidateRedirect({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { lang, slug, tab = [] } = await params;
  const path = tab.map((part) => `/${part}`).join("") as PersonTabPath;
  if (!isLang(lang) || !TABS.includes(path)) notFound();
  const id = decodeURIComponent(slug);
  let redirectTo: string | null = null;
  try {
    const office = await findOfficeByKey(id);
    const level = office && officeOf(office);
    // A local body office's page has no tabs: their old tab addresses fall through to not found (or the manifesto).
    if (office && level && !(isLocalOffice(level) && path !== "")) {
      const { slug: own, id: personId } = office.person;
      const key = own && !(await sharedPersonSlugs()).has(own) ? own : personId;
      redirectTo = localePath(lang, routes.office(level, key, path));
    }
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, `${routes.person(slug)}${path}`)} />;
  }
  // Outside the try: permanentRedirect() throws Next's redirect signal.
  if (redirectTo) permanentRedirect(redirectTo);
  if (path === "" && isApiPersonId(id)) {
    let person: LivePerson | null;
    try {
      person = await loadPerson(id);
    } catch (error) {
      return <PlaceError lang={lang} error={error} retryHref={localePath(lang, routes.person(id))} />;
    }
    if (!person) notFound();
    return (
      <main id="main" tabIndex={-1} className="flex-1 pb-12 desk:pb-20">
        <CandidateView lang={lang} person={person} />
      </main>
    );
  }
  if (path !== "/manifesto") notFound();

  // ?year= picks the manifesto (its election year pills, v1.2 GET /manifestos).
  const { year } = await searchParams;
  let manifesto: LiveManifesto | null = process.env.NODE_ENV === "development" ? previewManifesto(id, year) : null;
  if (!manifesto && isApiPersonId(id)) {
    try {
      manifesto = await loadManifesto(id, year);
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
