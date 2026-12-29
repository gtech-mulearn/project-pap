import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { AsOf } from "@/components/layout";
import { PersonSourcesView } from "@/components/sections/people";
import { pageAlternates } from "@/lib/alternates";
import { pageAsOf } from "@/lib/api/as-of";
import { pick } from "@/lib/api/format";
import { isLang, t } from "@/lib/i18n";
import { personSourcesQuery, isOffice, loadOfficePage, prefetchPersonOverview, type OfficePageParams } from "@/lib/person";
import { routes } from "@/lib/routes";

type Params = Promise<OfficePageParams>;

/** ISR, like the overview: built on the first visit, then refreshed at most once a minute. */
export const revalidate = 60;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, office, slug } = await params;
  if (!isLang(lang) || !isOffice(office)) return {};
  const { person } = await prefetchPersonOverview(slug);
  if (!person) return {};
  return { title: `${t(lang, "person.tab_sources")} · ${pick(person.name, lang)} · ${t(lang, "site.name")}`, alternates: pageAlternates(lang, routes.office(person.level, person.slug, "/sources")) };
}

/** Desktop and Phone · 13e · MLA and 14e · MP · Sources (Figma 595:78356, 595:78761; 595:90551, 595:90978), from the live PAP API. */
export default async function PersonSourcesPage({ params }: { params: Params }) {
  const { lang, queryClient, person } = await loadOfficePage(await params, "/sources");
  // Records are only asked for when the person cites any, like the client hook. A failed load throws to the error page (#103).
  if (person.sourceCount > 0) await queryClient.fetchQuery(personSourcesQuery(person.slug));

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-12 desk:pb-20">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <PersonSourcesView lang={lang} slug={person.slug} />
      </HydrationBoundary>
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
