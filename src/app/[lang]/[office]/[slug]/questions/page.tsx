import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsOf } from "@/components/layout";
import { PersonNiyamasabhaView } from "@/components/sections/people";
import { pageAsOf } from "@/lib/api/as-of";
import { isLang } from "@/lib/i18n";
import { isOffice, loadOfficePage, prefetchPersonOverview } from "@/lib/person";
import { personMeta } from "@/lib/person/meta";

type Params = PageProps<"/[lang]/[office]/[slug]/questions">["params"];

/** ISR, like the overview: built on the first visit, then refreshed at most once a minute. */
export const revalidate = 60;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, office, slug } = await params;
  if (!isLang(lang) || !isOffice(office)) return {};
  const { person } = await prefetchPersonOverview(slug);
  if (!person) return {};
  return personMeta(lang, person, "/questions", "mla.niyamasabha_phase_2");
}

/** Desktop and Phone · 13f · MLA · Niyamasabha (Figma 595:79970, 595:80460): the Phase 2 notice only, for now. */
export default async function PersonNiyamasabhaPage({ params }: { params: Params }) {
  const { lang, queryClient, person } = await loadOfficePage(await params, "/questions");
  // MLA only for now: the MP versions of this tab (14a, 14d) are separate pages, and an MP has no Niyamasabha tab.
  if (person.level !== "mla") notFound();

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-12 desk:pb-20">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <PersonNiyamasabhaView lang={lang} slug={person.slug} />
      </HydrationBoundary>
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
