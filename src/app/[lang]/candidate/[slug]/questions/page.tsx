import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PersonNiyamasabhaView } from "@/components/sections/people";
import { pick } from "@/lib/api/format";
import { isLang, t } from "@/lib/i18n";
import { prefetchPersonOverview } from "@/lib/person";

type Params = Promise<{ lang: string; slug: string }>;

/** ISR, like the overview: built on the first visit, then refreshed at most once a minute. */
export const revalidate = 60;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const { person } = await prefetchPersonOverview(slug);
  if (!person) return {};
  return { title: `${t(lang, "mla.niyamasabha_phase_2")} · ${pick(person.name, lang)} · ${t(lang, "site.name")}` };
}

/** Desktop and Phone · 13f · MLA · Niyamasabha (Figma 595:79970, 595:80460): the Phase 2 notice only, for now. */
export default async function PersonNiyamasabhaPage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();
  const { queryClient, person } = await prefetchPersonOverview(slug);
  // MLA only for now: the MP versions of this tab (14a, 14d) are separate pages, and an MP has no Niyamasabha tab.
  if (!person || person.level !== "mla") notFound();

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-12 desk:pb-20">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <PersonNiyamasabhaView lang={lang} slug={slug} />
      </HydrationBoundary>
    </main>
  );
}
