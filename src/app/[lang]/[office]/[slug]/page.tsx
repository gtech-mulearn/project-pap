import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { PersonOverviewView } from "@/components/sections/people";
import { pick } from "@/lib/api/format";
import { isLang, t } from "@/lib/i18n";
import { isOffice, loadOfficePage, prefetchPersonOverview, type OfficePageParams } from "@/lib/person";

type Params = Promise<OfficePageParams>;

/** ISR: built on the first visit, then refreshed at most once a minute, like the API cache (lib/api/client). */
export const revalidate = 60;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, office, slug } = await params;
  if (!isLang(lang) || !isOffice(office)) return {};
  const { person } = await prefetchPersonOverview(slug);
  if (!person) return {};
  return { title: `${pick(person.name, lang)} · ${t(lang, "site.name")}` };
}

/** Desktop and Phone · 13 · MLA · Overview (Figma 595:69565, 595:70142), from the live PAP API. */
export default async function PersonPage({ params }: { params: Params }) {
  const { lang, queryClient, person } = await loadOfficePage(await params, "");

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-12 desk:pb-20">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <PersonOverviewView lang={lang} slug={person.slug} />
      </HydrationBoundary>
    </main>
  );
}
