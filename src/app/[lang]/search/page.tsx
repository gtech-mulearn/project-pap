import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AsOf } from "@/components/layout";
import { QueryProvider } from "@/components/providers";
import { PlaceError } from "@/components/sections/places";
import { SearchResultsView } from "@/components/sections/search";
import { loadSearch, MIN_QUERY_LENGTH } from "@/lib/api/adapters/search";
import { pageAsOf } from "@/lib/api/as-of";
import { isLang, localePath, t } from "@/lib/i18n";
import { describe, pageMeta } from "@/lib/page-meta";
import { routes, searchHref } from "@/lib/routes";

type Params = PageProps<"/[lang]/search">["params"];
type SearchParams = PageProps<"/[lang]/search">["searchParams"];

function readQuery(q: string | string[] | undefined) {
  return (Array.isArray(q) ? q[0] : q)?.trim() ?? "";
}

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: SearchParams }): Promise<Metadata> {
  const [{ lang }, { q }] = await Promise.all([params, searchParams]);
  if (!isLang(lang)) return {};
  const query = readQuery(q);
  // API reference §22: search result pages must not be indexed.
  const title = query ? t(lang, "search.title", { q: query }) : t(lang, "search.crumb");
  return {
    ...pageMeta({ lang, path: query ? searchHref(query) : routes.search, title, description: describe(title, t(lang, "search.label")) }),
    robots: { index: false },
  };
}

/**
 * Desktop and Phone · 03 Search results, route /search?q=… (English) and /ml/search?q=… (Malayalam), from
 * GET /search. No query → Home, where searching starts (Figma has no empty-search screen). A one-letter query asks for
 * more (the API needs two). The API failing → the V6 error state, never "no match".
 */
export default async function SearchPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const [{ lang }, { q }] = await Promise.all([params, searchParams]);
  if (!isLang(lang)) notFound();
  const query = readQuery(q);
  if (!query) redirect(localePath(lang, "/"));

  const tooShort = query.length < MIN_QUERY_LENGTH;
  let found: Awaited<ReturnType<typeof loadSearch>>;
  try {
    found = await loadSearch(query);
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, searchHref(query))} />;
  }

  return (
    <QueryProvider>
      <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
        {/* key: a new search starts over (the box holds the new query, the "All" chip is selected). */}
        <SearchResultsView key={query} lang={lang} query={query} results={found.results} counts={found.counts} tooShort={tooShort} message={found.message} />
        <AsOf lang={lang} date={pageAsOf()} />
      </main>
    </QueryProvider>
  );
}
