import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsOf } from "@/components/layout";
import { PlaceError } from "@/components/sections/places";
import { FundsView } from "@/components/sections/records";
import { liveCopy } from "@/data/live-copy";
import { findPlaceBySlug, getPlace, loadFunds, localizeFact, type LiveFunds } from "@/lib/api";
import { pageAsOf } from "@/lib/api/as-of";
import { isLang, localePath } from "@/lib/i18n";
import { describe, pageMeta } from "@/lib/page-meta";
import { routes } from "@/lib/routes";

type Params = PageProps<"/[lang]/places/[slug]/funds">["params"];
type Search = Promise<{ year?: string | string[]; scheme?: string | string[] }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const item = await findPlaceBySlug(slug).catch(() => null);
  const detail = item ? await getPlace(item.id).catch(() => null) : null;
  if (!detail) return {};
  const title = describe(liveCopy.funds.title[lang], localizeFact(detail.name)[lang]);
  return pageMeta({ lang, path: routes.placeFunds(slug), title, description: title });
}

/**
 * 20 Funds and debt, route /places/[slug]/funds?year=2026-27&scheme={id} (the URL the place pages already link), from
 * GET /funds and GET /loans. Local bodies only; other places are a 404. An unknown ?year= shows the newest year,
 * an unknown ?scheme= every scheme.
 */
export default async function FundsPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const [{ lang, slug }, { year, scheme }] = await Promise.all([params, searchParams]);
  if (!isLang(lang)) notFound();

  let funds: LiveFunds | null;
  try {
    funds = await loadFunds(slug);
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, routes.placeFunds(slug))} />;
  }
  if (!funds) notFound();

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <FundsView
        lang={lang}
        funds={funds}
        year={typeof year === "string" ? year : undefined}
        scheme={typeof scheme === "string" ? scheme : undefined}
      />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
