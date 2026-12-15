import { HydrationBoundary, QueryClient, dehydrate } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DistrictBody, DistrictHeading, DistrictHero } from "@/components/sections/district";
import { DISTRICTS } from "@/data";
import { districtQuery } from "@/lib/district";
import { isLang, t } from "@/lib/i18n";
import { LIVE_DISTRICT_SLUGS } from "@/lib/mock-data";

type Params = Promise<{ lang: string; slug: string }>;

/** Only districts with records get a page; the rest 404 until their own design (04c) is built. */
export const dynamicParams = false;

export function generateStaticParams() {
  return LIVE_DISTRICT_SLUGS.map((slug) => ({ slug }));
}

function findDistrict(slug: string) {
  return DISTRICTS.find((district) => district.slug === slug && district.live);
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

/** Desktop and Phone · 04 · District · Ernakulam (pilot) (Figma 595:43769, 595:44463). Static, prefetched at build. */
export default async function DistrictPage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  const district = findDistrict(slug);
  if (!isLang(lang) || !district) notFound();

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
