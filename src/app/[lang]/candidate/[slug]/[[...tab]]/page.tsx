import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { AsOf, JsonLd } from "@/components/layout";
import { CandidateView } from "@/components/sections/people";
import { PlaceError } from "@/components/sections/places";
import { ManifestoView } from "@/components/sections/records";
import { siteUrl } from "@/lib/alternates";
import { loadManifesto, loadProfileDeclaration, type LiveManifesto } from "@/lib/api";
import { loadPerson, type LivePerson } from "@/lib/api/adapters/person";
import { pageAsOf } from "@/lib/api/as-of";
import { isSharedSlug } from "@/lib/api/services";
import { isApiPersonId } from "@/lib/api/slugs";
import { isLang, localePath, t } from "@/lib/i18n";
import { describe, pageMeta } from "@/lib/page-meta";
import { isLocalOffice } from "@/lib/person/office";
import { findOfficeByKey, officeOf } from "@/lib/person/person";
import { routes, type PersonTabPath } from "@/lib/routes";

type Params = PageProps<"/[lang]/candidate/[slug]/[[...tab]]">["params"];
type Search = Promise<{ year?: string }>;

const TABS: readonly PersonTabPath[] = ["", "/position", "/manifesto", "/projects", "/funds", "/sources", "/questions"];

/** API answers are cached for a minute (the manifesto's ?year= makes the page render per request). */
export const revalidate = 60;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug, tab = [] } = await params;
  const id = decodeURIComponent(slug);
  if (!isLang(lang) || !isApiPersonId(id)) return {};
  if (tab.length > 0 && tab.join() !== "manifesto") return {};
  const person = await loadPerson(id).catch(() => null);
  if (!person) return {};
  const name = person.name[lang];
  if (tab.length > 0) {
    const title = describe(t(lang, "person.tab_manifesto"), name);
    return pageMeta({ lang, path: routes.manifesto(id), title, description: describe(title, person.eyebrow[lang]), photo: person.photo });
  }
  return pageMeta({ lang, path: routes.person(id), title: name, description: describe(name, person.eyebrow[lang]), photo: person.photo });
}

/**
 * The old address of a sitting MLA's or MP's v6 page, /candidate/[slug or API id]/[tab], moved for good to
 * /mla/[slug]/[tab] or /mp/[slug]/[tab]; a local body office's /candidate/[slug or API id] to /mayor, /chairperson,
 * /president, /councillor or /member/[slug] (their API id when that slug is shared). Anyone else with an API ID
 * (a former representative, a candidate) has their v6 page here: CandidateView. Anyone else is not found,
 * except at /manifesto: V6 Records · 17 Manifesto for anyone else with an API ID (GET /promises?person=).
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
      const key = own && !(await isSharedSlug(own)) ? own : personId;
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
    const declaration = await loadProfileDeclaration(id);
    return (
      <main id="main" tabIndex={-1} className="flex-1 pb-12 desk:pb-20">
        <CandidateView lang={lang} person={person} declaration={declaration} />
        <JsonLd type="Person" name={person.name[lang]} url={siteUrl(localePath(lang, routes.person(id)))} image={person.photo ?? undefined} jobTitle={person.eyebrow[lang]} />
        <AsOf lang={lang} date={pageAsOf()} />
      </main>
    );
  }
  if (path !== "/manifesto" || !isApiPersonId(id)) notFound();

  // ?year= picks the manifesto (its election year pills, v1.2 GET /manifestos).
  const { year } = await searchParams;
  let manifesto: LiveManifesto | null;
  try {
    manifesto = await loadManifesto(id, year);
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, routes.manifesto(id))} />;
  }
  if (!manifesto) notFound();
  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <ManifestoView lang={lang} manifesto={manifesto} />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
