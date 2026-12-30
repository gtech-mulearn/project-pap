import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { AsOf } from "@/components/layout";
import { PersonFundsView } from "@/components/sections/people";
import { pageAsOf } from "@/lib/api/as-of";
import { isLang } from "@/lib/i18n";
import { personFundsQuery, personProjectsQuery, isOffice, loadOfficePage, prefetchPersonOverview } from "@/lib/person";
import { personMeta } from "@/lib/person/meta";

type Params = PageProps<"/[lang]/[office]/[slug]/funds">["params"];

/** ISR, like the overview: built on the first visit, then refreshed at most once a minute. */
export const revalidate = 60;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, office, slug } = await params;
  if (!isLang(lang) || !isOffice(office)) return {};
  const { person } = await prefetchPersonOverview(slug);
  if (!person) return {};
  return personMeta(lang, person, "/funds", "person.tab_funds");
}

/** Desktop and Phone · 13d · MLA and 14d · MP · Funds (Figma 595:76653, 595:77079; 595:88797, 595:89231), from the live PAP API. */
export default async function PersonFundsPage({ params }: { params: Params }) {
  const { lang, queryClient, person } = await loadOfficePage(await params, "/funds");
  // Funds answer null while not added.
  // A failed funds load throws to the error page instead of showing "not added" (#103). Works only feed the "See the
  // N projects" row: their failure hides that row, not the page.
  await Promise.all([
    queryClient.fetchQuery(personFundsQuery(person.slug)),
    queryClient.fetchQuery(personProjectsQuery(person.slug)).catch(() => undefined),
  ]);

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-12 desk:pb-20">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <PersonFundsView lang={lang} slug={person.slug} />
      </HydrationBoundary>
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
