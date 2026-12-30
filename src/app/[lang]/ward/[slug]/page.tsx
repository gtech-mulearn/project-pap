import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsOf, JsonLd } from "@/components/layout";
import { PlaceError, WardPage as WardView } from "@/components/sections/places";
import type { Ward } from "@/data/places";
import { siteUrl } from "@/lib/alternates";
import { loadWard } from "@/lib/api";
import { pageAsOf } from "@/lib/api/as-of";
import { isLang, localePath, t } from "@/lib/i18n";
import { describe, pageMeta } from "@/lib/page-meta";
import { routes } from "@/lib/routes";

type Params = PageProps<"/[lang]/ward/[slug]">["params"];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const ward = await loadWard(slug).catch(() => null);
  return ward ? pageMeta({ lang, path: routes.ward(slug), title: ward.pageTitle[lang], description: describe(ward.name[lang], ward.header.summary[lang], t(lang, "meta.ward")) }) : {};
}

/**
 * Places → 10 Ward, route /ward/[slug] with slug "<local body slug>-ward-<number>"
 * (e.g. /ward/kalamassery-municipality-2025-ward-12), from the PAP API. Unknown ward → 404; API failure → PlaceError.
 */
export default async function WardPage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();

  let ward: Ward | null;
  try {
    ward = await loadWard(slug);
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, `/ward/${slug}`)} />;
  }
  if (!ward) notFound();

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <WardView lang={lang} ward={ward} />
      <JsonLd type="Place" name={ward.pageTitle[lang]} url={siteUrl(localePath(lang, routes.ward(slug)))} />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
