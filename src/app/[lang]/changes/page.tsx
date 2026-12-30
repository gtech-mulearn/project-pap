import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsOf } from "@/components/layout";
import { ChangesView } from "@/components/sections/changes/ChangesView";
import { PlaceError } from "@/components/sections/places";
import { pageAsOf } from "@/lib/api/as-of";
import { ApiError } from "@/lib/api/client";
import { changesHref, loadChanges, readFilters, type ChangesPage, type ChangesQuery } from "@/lib/changes";
import { isLang, localePath, t } from "@/lib/i18n";
import { pageMeta } from "@/lib/page-meta";

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<ChangesQuery> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  if (!isLang(lang)) return {};
  return pageMeta({ lang, path: changesHref(readFilters(query)), title: t(lang, "changes.title"), description: t(lang, "changes.lead") });
}

/** What changed, route /changes?type=…&corrections=true&id=…&after=… (#114), from the live PAP API. */
export default async function ChangesRoute({ params, searchParams }: Props) {
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  if (!isLang(lang)) notFound();

  let page: ChangesPage;
  try {
    page = await loadChanges(query);
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) notFound();
    // From the newest again: an `after` the log does not have is an error too.
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, changesHref({ ...readFilters(query), after: "" }))} />;
  }

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <ChangesView lang={lang} page={page} />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
