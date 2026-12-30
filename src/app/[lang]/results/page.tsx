import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AsOf } from "@/components/layout";
import { PlaceError } from "@/components/sections/places";
import { ResultsView } from "@/components/sections/results/ResultsView";
import { pageAsOf } from "@/lib/api/as-of";
import { isLang, localePath, t } from "@/lib/i18n";
import { describe, pageMeta } from "@/lib/page-meta";
import { loadResultsPage, resultsHref, type ResultsPage, type ResultsQuery } from "@/lib/results";
import { routes } from "@/lib/routes";

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<ResultsQuery> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const title = t(lang, "results.title");
  // Every filtered view names the whole list as its address, so a search engine keeps one page of it.
  return pageMeta({ lang, path: routes.results(), title, description: describe(title, t(lang, "results.lead")) });
}

/** Election results, route /results?election=…&place=…&page=… (#115), from GET /contests. */
export default async function ResultsRoute({ params, searchParams }: Props) {
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  if (!isLang(lang)) notFound();

  let results: ResultsPage;
  try {
    results = await loadResultsPage(query);
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, routes.results())} />;
  }
  if (results.page > results.pages) redirect(localePath(lang, resultsHref(results, results.pages)));

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <ResultsView lang={lang} results={results} />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
