import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { AsOf } from "@/components/layout";
import { PersonProjectsView } from "@/components/sections/people";
import { pageAlternates } from "@/lib/alternates";
import { pageAsOf } from "@/lib/api/as-of";
import { pick } from "@/lib/api/format";
import { isLang, t } from "@/lib/i18n";
import { personProjectsQuery, isOffice, loadOfficePage, prefetchPersonOverview, type OfficePageParams } from "@/lib/person";
import { routes } from "@/lib/routes";

type Params = Promise<OfficePageParams>;

/** ISR, like the overview: built on the first visit, then refreshed at most once a minute. */
export const revalidate = 60;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, office, slug } = await params;
  if (!isLang(lang) || !isOffice(office)) return {};
  const { person } = await prefetchPersonOverview(slug);
  if (!person) return {};
  return { title: `${t(lang, "person.tab_projects")} · ${pick(person.name, lang)} · ${t(lang, "site.name")}`, alternates: pageAlternates(lang, routes.office(person.level, person.slug, "/projects")) };
}

/** Desktop and Phone · 13c · MLA and 14c · MP · Projects (Figma 595:75156, 595:75527; 595:87508, 595:87827), from the live PAP API. */
export default async function PersonProjectsPage({ params }: { params: Params }) {
  const { lang, queryClient, person } = await loadOfficePage(await params, "/projects");
  // Always asked for: a null projectCount may be a failed load, which must throw to the error page here (#103).
  await queryClient.fetchQuery(personProjectsQuery(person.slug));

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-12 desk:pb-20">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <PersonProjectsView lang={lang} slug={person.slug} />
      </HydrationBoundary>
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
