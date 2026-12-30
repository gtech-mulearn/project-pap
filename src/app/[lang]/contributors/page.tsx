import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsOf } from "@/components/layout";
import { ContributionsView } from "@/components/sections/contributions/ContributionsView";
import { PlaceError } from "@/components/sections/places";
import { pageAsOf } from "@/lib/api/as-of";
import { loadContributions, readAction, type ContributionsPage } from "@/lib/contributions";
import { isLang, localePath, t } from "@/lib/i18n";
import { pageMeta } from "@/lib/page-meta";
import { routes } from "@/lib/routes";

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ action?: string | string[] }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  if (!isLang(lang)) return {};
  return pageMeta({
    lang,
    path: routes.contributions(readAction(query.action)),
    title: t(lang, "contributions.title"),
    description: t(lang, "contributions.lead"),
  });
}

/** What was done to the facts, route /contributors?action=… (#139), from the live PAP API. */
export default async function ContributorsRoute({ params, searchParams }: Props) {
  const [{ lang }, query] = await Promise.all([params, searchParams]);
  if (!isLang(lang)) notFound();
  const action = readAction(query.action);

  let page: ContributionsPage;
  try {
    page = await loadContributions(action);
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, routes.contributions(action))} />;
  }

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <ContributionsView lang={lang} page={page} />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
