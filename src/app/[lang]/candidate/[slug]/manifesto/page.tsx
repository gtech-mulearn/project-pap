import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PersonManifestoView } from "@/components/sections/people";
import { PlaceError } from "@/components/sections/places";
import { ManifestoView } from "@/components/sections/records";
import { previewManifesto } from "@/data/records-preview";
import { loadManifesto, loadPerson, type LiveManifesto } from "@/lib/api";
import { pick } from "@/lib/api/format";
import { isApiPersonId } from "@/lib/api/slugs";
import { isLang, localePath, t } from "@/lib/i18n";
import { personPromisesQuery, prefetchPersonOverview } from "@/lib/person";
import { routes } from "@/lib/routes";

type Params = Promise<{ lang: string; slug: string }>;
type Search = Promise<{ year?: string }>;

/** ISR, like the overview: built on the first visit, then refreshed at most once a minute. */
export const revalidate = 60;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const id = decodeURIComponent(slug);
  const sample = previewManifesto(id, undefined);
  if (sample) return { title: `${t(lang, "records.manifesto.title")} · ${sample.person.name[lang]} · ${t(lang, "site.name")}` };
  if (isApiPersonId(id)) {
    const person = await loadPerson(id).catch(() => null);
    return person ? { title: `${t(lang, "records.manifesto.title")} · ${person.name[lang]} · ${t(lang, "site.name")}` } : {};
  }
  const { person } = await prefetchPersonOverview(slug);
  if (!person) return {};
  return { title: `${t(lang, "person.tab_manifesto")} · ${pick(person.name, lang)} · ${t(lang, "site.name")}` };
}

/**
 * One route, two templates (an API ID has a colon, a person slug never does):
 * - /candidate/[person slug]/manifesto: Desktop and Phone · 13b · MLA · Manifesto and promises (Figma 595:73196,
 *   595:73684), from the live PAP API.
 * - /candidate/[pap-person:…]/manifesto: V6 Records · 17 Manifesto, from GET /promises?person=. In `npm run dev` only,
 *   the Figma sample manifesto (/candidate/mla/manifesto, ?year=2021) previews it: data/records-preview.ts.
 */
export default async function PersonManifestoPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();
  const id = decodeURIComponent(slug);

  // searchParams is read in development only, so production pages stay ISR.
  const sample = process.env.NODE_ENV === "development" ? previewManifesto(id, (await searchParams).year) : null;
  if (sample) {
    return (
      <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
        <ManifestoView lang={lang} manifesto={sample} />
      </main>
    );
  }

  if (isApiPersonId(id)) {
    let manifesto: LiveManifesto | null;
    try {
      manifesto = await loadManifesto(id);
    } catch (error) {
      return <PlaceError lang={lang} error={error} retryHref={localePath(lang, routes.manifesto(id))} />;
    }
    if (!manifesto) notFound();
    return (
      <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
        <ManifestoView lang={lang} manifesto={manifesto} />
      </main>
    );
  }

  const { queryClient, person } = await prefetchPersonOverview(slug);
  if (!person) notFound();
  // Promises are only asked for once the API has added them (coverage), like the client hook.
  if (person.promisesAdded) await queryClient.prefetchQuery(personPromisesQuery(slug));

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-12 desk:pb-20">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <PersonManifestoView lang={lang} slug={slug} />
      </HydrationBoundary>
    </main>
  );
}
