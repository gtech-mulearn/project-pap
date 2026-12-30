import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsOf } from "@/components/layout";
import { PlaceError } from "@/components/sections/places";
import { ContestView } from "@/components/sections/results/ContestView";
import { pageAsOf } from "@/lib/api/as-of";
import { isLang, localePath, t } from "@/lib/i18n";
import { describe, pageMeta } from "@/lib/page-meta";
import { loadContest, type Contest } from "@/lib/results";
import { routes } from "@/lib/routes";

type Params = PageProps<"/[lang]/results/[id]">["params"];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, id } = await params;
  if (!isLang(lang)) return {};
  const contest = await loadContest(decodeURIComponent(id)).catch(() => null);
  if (!contest) return {};
  const title = describe(contest.seatFullName[lang], contest.election[lang]);
  return pageMeta({ lang, path: routes.result(contest.id), title, description: describe(title, t(lang, "results.meta")) });
}

/** One seat's result, route /results/[contest ID] (#115), from GET /contests/{id}. */
export default async function ContestRoute({ params }: { params: Params }) {
  const { lang, id: raw } = await params;
  if (!isLang(lang)) notFound();
  const id = decodeURIComponent(raw);

  let contest: Contest | null;
  try {
    contest = await loadContest(id);
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, routes.result(id))} />;
  }
  if (!contest) notFound();

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <ContestView lang={lang} contest={contest} />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
