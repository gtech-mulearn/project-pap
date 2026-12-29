import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AsOf } from "@/components/layout";
import { BrowseView } from "@/components/sections/browse/BrowseView";
import { PlaceError } from "@/components/sections/places";
import { pageAlternates } from "@/lib/alternates";
import { pageAsOf } from "@/lib/api/as-of";
import { browseHref, loadBrowsePage, readCategory, type BrowsePage, type BrowseQuery } from "@/lib/browse";
import { isLang, localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<BrowseQuery> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  if (!isLang(lang)) return {};
  return { title: `${t(lang, `browse.${readCategory(query)}`)} · ${t(lang, "browse.title")} · ${t(lang, "site.name")}`, alternates: pageAlternates(lang, routes.browse({ category: readCategory(query), page: typeof query.page === "string" ? query.page : undefined })) };
}

/** Browse and compare records, route /browse?category=…&place=…&party=…&year=…&page=… (#137), from the live PAP API. */
export default async function BrowseRoute({ params, searchParams }: Props) {
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  if (!isLang(lang)) notFound();

  let browse: BrowsePage;
  try {
    browse = await loadBrowsePage(query);
  } catch (error) {
    const retry = Object.fromEntries(Object.entries(query).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]));
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, routes.browse(retry))} />;
  }
  if (browse.page > browse.pages) redirect(localePath(lang, browseHref(browse, browse.pages)));

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <BrowseView lang={lang} browse={browse} />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
