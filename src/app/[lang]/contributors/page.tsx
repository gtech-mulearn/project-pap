import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsOf } from "@/components/layout";
import { ContributionsView } from "@/components/sections/contributions/ContributionsView";
import { PlaceError } from "@/components/sections/places";
import { pageAsOf } from "@/lib/api/as-of";
import { contributionsHref, loadContributions, readFilters, type ContributionsPage } from "@/lib/contributions";
import { isLang, localePath, t } from "@/lib/i18n";
import { pageMeta } from "@/lib/page-meta";

type Props = PageProps<"/[lang]/contributors">;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  if (!isLang(lang)) return {};
  return pageMeta({
    lang,
    path: contributionsHref(readFilters(query)),
    title: t(lang, "contributions.title"),
    description: t(lang, "contributions.lead"),
  });
}

/** What was done to the facts, route /contributors?action=…&after=… (#139), from the live PAP API. */
export default async function ContributorsRoute({ params, searchParams }: Props) {
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  if (!isLang(lang)) notFound();

  let page: ContributionsPage;
  try {
    page = await loadContributions(query);
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, contributionsHref(readFilters(query)))} />;
  }

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <ContributionsView lang={lang} page={page} />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
