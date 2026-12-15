import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PersonFundsView } from "@/components/sections/people";
import { pick } from "@/lib/api/format";
import { isLang, t } from "@/lib/i18n";
import { personFundsQuery, personProjectsQuery, isOffice, loadOfficePage, prefetchPersonOverview, type OfficePageParams } from "@/lib/person";

type Params = Promise<OfficePageParams>;

/** ISR, like the overview: built on the first visit, then refreshed at most once a minute. */
export const revalidate = 60;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, office, slug } = await params;
  if (!isLang(lang) || !isOffice(office)) return {};
  const { person } = await prefetchPersonOverview(slug);
  if (!person) return {};
  return { title: `${t(lang, "person.tab_funds")} · ${pick(person.name, lang)} · ${t(lang, "site.name")}` };
}

/** Desktop and Phone · 13d · MLA · Funds (Figma 595:76653, 595:77079), from the live PAP API. */
export default async function PersonFundsPage({ params }: { params: Params }) {
  const { lang, queryClient, person } = await loadOfficePage(await params, "/funds");
  // MLA only for now: the MP versions of this tab (14a, 14d) are separate pages, and an MP has no Niyamasabha tab.
  if (person.level !== "mla") notFound();
  // Funds answer null while not added; works (for the projects row) only once the API has added them.
  await Promise.all([
    queryClient.prefetchQuery(personFundsQuery(person.slug)),
    person.projectCount !== null && queryClient.prefetchQuery(personProjectsQuery(person.slug)),
  ]);

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-12 desk:pb-20">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <PersonFundsView lang={lang} slug={person.slug} />
      </HydrationBoundary>
    </main>
  );
}
