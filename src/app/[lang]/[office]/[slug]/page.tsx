import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { AsOf, JsonLd } from "@/components/layout";
import { ReportFooter } from "@/components/reader";
import { LocalOfficeView, PersonOverviewView, SharedSlugView } from "@/components/sections/people";
import { siteUrl } from "@/lib/alternates";
import { loadProfileDeclaration } from "@/lib/api";
import { pageAsOf } from "@/lib/api/as-of";
import { pick } from "@/lib/api/format";
import { isLang, localePath, t } from "@/lib/i18n";
import { pageMeta } from "@/lib/page-meta";
import { isLocalOffice, isOffice, loadOfficePage, loadPersonElections, loadSharedSlugPeople, prefetchPersonOverview } from "@/lib/person";
import { officeLine, personMeta } from "@/lib/person/meta";
import { routes } from "@/lib/routes";

type Params = PageProps<"/[lang]/[office]/[slug]">["params"];

/** ISR: built on the first visit, then refreshed at most once a minute, like the API cache (lib/api/client). */
export const revalidate = 60;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, office, slug } = await params;
  if (!isLang(lang) || !isOffice(office)) return {};
  const shared = await loadSharedSlugPeople(slug);
  if (shared) return pageMeta({ lang, path: routes.office(office, slug), title: t(lang, "person.shared_slug_title"), description: t(lang, "person.shared_slug_lead", { count: shared.length }) });
  const { person } = await prefetchPersonOverview(slug);
  if (!person) return {};
  return personMeta(lang, person);
}

/**
 * Desktop and Phone · 13 · MLA and 14 · MP · Overview (Figma 595:69565, 595:70142; 595:81946, 595:82520), and the one
 * page of a local body office: 15 · Mayor (595:92269, 595:92839), 15a · Chairperson, 15b · Councillor (595:96108,
 * 595:96489) and a panchayat's ward member, 15c · President. From the live PAP API.
 * A slug several people share answers "Which person?" with a link to each, never a 404 or one of them (#42).
 */
export default async function PersonPage({ params }: { params: Params }) {
  const page = await params;
  const shared = isLang(page.lang) && isOffice(page.office) ? await loadSharedSlugPeople(page.slug) : null;
  if (shared && isLang(page.lang)) {
    return (
      // A screen high: the page is short, and the footer would jump up when it replaces the loading screen (#239).
      <main id="main" tabIndex={-1} className="min-h-dvh flex-1 pb-12 desk:pb-20">
        <SharedSlugView lang={page.lang} people={shared} />
        <ReportFooter lang={page.lang} />
        <AsOf lang={page.lang} date={pageAsOf()} />
      </main>
    );
  }
  const { lang, queryClient, person } = await loadOfficePage(page, "");
  // An MLA's or MP's elections are on their Position tab.
  const [elections, declaration] = await Promise.all([
    isLocalOffice(person.level) ? loadPersonElections(person.id) : [],
    // A president's page has no Profile (Figma 15c).
    person.declarationAdded && person.level !== "president" ? loadProfileDeclaration(person.id) : null,
  ]);

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-12 desk:pb-20">
      <HydrationBoundary state={dehydrate(queryClient)}>
        {isLocalOffice(person.level) ? (
          <LocalOfficeView lang={lang} slug={person.slug} elections={elections} declaration={declaration} />
        ) : (
          <PersonOverviewView lang={lang} slug={person.slug} declaration={declaration} />
        )}
      </HydrationBoundary>
      <JsonLd
        type="Person"
        name={pick(person.name, lang) ?? ""}
        url={siteUrl(localePath(lang, routes.office(person.level, person.slug)))}
        image={person.photo ?? undefined}
        jobTitle={officeLine(lang, person)}
      />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
