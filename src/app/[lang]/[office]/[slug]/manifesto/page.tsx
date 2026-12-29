import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { AsOf } from "@/components/layout";
import { PersonManifestoView } from "@/components/sections/people";
import { pageAlternates } from "@/lib/alternates";
import { pageAsOf } from "@/lib/api/as-of";
import { pick } from "@/lib/api/format";
import { isLang, t } from "@/lib/i18n";
import { personPromisesQuery, isOffice, loadOfficePage, prefetchPersonOverview, type OfficePageParams } from "@/lib/person";
import { routes } from "@/lib/routes";

type Params = Promise<OfficePageParams>;

/** ISR, like the overview: built on the first visit, then refreshed at most once a minute. */
export const revalidate = 60;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, office, slug } = await params;
  if (!isLang(lang) || !isOffice(office)) return {};
  const { person } = await prefetchPersonOverview(slug);
  if (!person) return {};
  return { title: `${t(lang, "person.tab_manifesto")} · ${pick(person.name, lang)} · ${t(lang, "site.name")}`, alternates: pageAlternates(lang, routes.office(person.level, person.slug, "/manifesto")) };
}

/** Desktop and Phone · 13b · MLA and 14b · MP · Manifesto and promises (Figma 595:73196, 595:73684; 595:85786, 595:84977), from the live PAP API. */
export default async function PersonManifestoPage({ params }: { params: Params }) {
  const { lang, queryClient, person } = await loadOfficePage(await params, "/manifesto");
  // Promises are only asked for once the API has added them (coverage), like the client hook. fetch, not prefetch:
  // a failed load must reach the error page, not render as "not added yet" (#103).
  if (person.promisesAdded) await queryClient.fetchInfiniteQuery(personPromisesQuery(person.slug));

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-12 desk:pb-20">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <PersonManifestoView lang={lang} slug={person.slug} />
      </HydrationBoundary>
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
