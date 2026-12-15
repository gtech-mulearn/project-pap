import { HydrationBoundary, QueryClient, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DistrictBody, DistrictHeading, DistrictHero, DistrictLater } from "@/components/sections/district";
import { DISTRICTS } from "@/data";
import { districtQuery } from "@/lib/district";
import { isLang, t } from "@/lib/i18n";

type Params = Promise<{ lang: string; slug: string }>;

/** All 14 districts get a page: the live one (04), the rest "not live yet" (04c). Other slugs 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return DISTRICTS.map(({ slug }) => ({ slug }));
}

function findDistrict(slug: string) {
  return DISTRICTS.find((district) => district.slug === slug);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  const district = findDistrict(slug);
  if (!isLang(lang) || !district) return {};
  return {
    title: `${t(lang, `district.${district.slug}.name`)} · ${t(lang, "site.name")}`,
    description: t(lang, `district.${district.slug}.landmark`),
  };
}

/** Desktop and Phone · 04 · District · Ernakulam (pilot) (Figma 595:43769, 595:44463), or 04c for the others. Static, prefetched at build. */
export default async function DistrictPage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  const district = findDistrict(slug);
  if (!isLang(lang) || !district) notFound();
  if (!district.live) {
    return (
      <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
        <DistrictLater lang={lang} slug={district.slug} />
      </main>
    );
  }

  const queryClient = new QueryClient();
  const detail = await queryClient.fetchQuery(districtQuery(district.slug));
  if (!detail) notFound();

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <DistrictHero lang={lang} />
      <DistrictHeading lang={lang} slug={district.slug} />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <DistrictBody lang={lang} slug={district.slug} />
      </HydrationBoundary>
    </main>
  );
}
