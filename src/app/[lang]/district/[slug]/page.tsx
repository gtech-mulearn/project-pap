import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsOf } from "@/components/layout";
import { ReportFooter } from "@/components/reader";
import { DistrictBody, DistrictHeading, DistrictHero, DistrictLater } from "@/components/sections/district";
import { PlaceError } from "@/components/sections/places";
import { DISTRICTS } from "@/data";
import { pageAlternates } from "@/lib/alternates";
import { loadDistrict } from "@/lib/api";
import { pageAsOf } from "@/lib/api/as-of";
import { districtPageMeta } from "@/lib/district";
import type { DistrictDetail } from "@/lib/mock-data.types";
import { isLang, localePath } from "@/lib/i18n";

type Params = Promise<{ lang: string; slug: string }>;

/** All 14 districts get a page: the live one (04), the rest "not live yet" (04c). Other slugs 404. */
export const dynamicParams = false;

/**
 * Rendered per request, like the place pages: the API client's fetch cache still reads the API at most once a minute,
 * but a failed read is not cached, whereas a prerendered (ISR) page would keep a build-time API error as the page.
 */
export const dynamic = "force-dynamic";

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
  return { ...districtPageMeta(lang, district.slug, district.live), alternates: pageAlternates(lang, `/district/${district.slug}`) };
}

/** Desktop and Phone · 04 · District · Ernakulam (pilot) (Figma 595:43769, 595:44463), or 04c for the others. Read from the API. */
export default async function DistrictPage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  const district = findDistrict(slug);
  if (!isLang(lang) || !district) notFound();
  if (!district.live) {
    return (
      <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
        <DistrictLater lang={lang} slug={district.slug} />
        <ReportFooter lang={lang} />
      </main>
    );
  }

  let detail: DistrictDetail | null;
  try {
    detail = await loadDistrict(district.slug);
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, `/district/${district.slug}`)} />;
  }
  if (!detail) notFound();

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <DistrictHero lang={lang} />
      <DistrictHeading lang={lang} slug={district.slug} />
      <DistrictBody lang={lang} slug={district.slug} district={detail} />
      <ReportFooter lang={lang} />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
