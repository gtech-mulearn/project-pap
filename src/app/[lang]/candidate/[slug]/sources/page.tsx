import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PersonSourcesView } from "@/components/sections/people";
import { pick } from "@/lib/api/format";
import { isLang, t } from "@/lib/i18n";
import { personSourcesQuery, prefetchPersonOverview } from "@/lib/person";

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
  return { title: `${t(lang, "person.tab_sources")} · ${pick(person.name, lang)} · ${t(lang, "site.name")}` };
}

/** Desktop and Phone · 13e · MLA · Sources (Figma 595:78356, 595:78761), from the live PAP API. */
export default async function PersonSourcesPage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();
  const { queryClient, person } = await prefetchPersonOverview(slug);
  if (!person) notFound();
  // Records are only asked for when the person cites any, like the client hook.
  if (person.sourceCount > 0) await queryClient.prefetchQuery(personSourcesQuery(slug));

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-12 desk:pb-20">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <PersonSourcesView lang={lang} slug={slug} />
      </HydrationBoundary>
    </main>
  );
}
