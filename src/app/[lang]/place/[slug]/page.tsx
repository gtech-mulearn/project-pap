import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsOf, JsonLd } from "@/components/layout";
import { AssemblyPage, earlierTerm, LocalBodyPage, LokSabhaPage, PlaceError } from "@/components/sections/places";
import type { Place } from "@/data/places";
import { siteUrl } from "@/lib/alternates";
import { electionView, findPlaceBySlug, getPlace, loadPlace } from "@/lib/api";
import { pageAsOf } from "@/lib/api/as-of";
import { findElection } from "@/lib/elections";
import { isLang, localePath } from "@/lib/i18n";
import { placeFullName, placePageMeta } from "@/lib/place-meta";
import { routes, withQuery } from "@/lib/routes";

type Params = PageProps<"/[lang]/place/[slug]">["params"];
type SearchParams = PageProps<"/[lang]/place/[slug]">["searchParams"];

/** The place's own record; null when it is unknown or the API fails. */
async function placeDetail(slug: string) {
  const item = await findPlaceBySlug(slug).catch(() => null);
  return item ? getPlace(item.id).catch(() => null) : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const detail = await placeDetail(slug);
  return detail ? placePageMeta(lang, slug, detail) : {};
}

/**
 * Places, route /place/[slug] (API slugs; Lok Sabha seats end in "-lok-sabha"), from the PAP API:
 * assembly seat → 05 (or 11 while its local bodies are not loaded), Lok Sabha → 06,
 * municipality → 07, corporation → 08, grama panchayat → 09 (12 for missing sections).
 * Unknown slug → 404; the API failing → PlaceError, never sample data.
 * `?election=` is the term chosen in the page's term menu (States 05t → 05p, 06t); terms the menu does not offer are
 * ignored.
 */
export default async function PlacePage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const [{ lang, slug }, { election: electionValue }] = await Promise.all([params, searchParams]);
  if (!isLang(lang)) notFound();
  const election = earlierTerm(findElection(electionValue));
  const view = electionView(election);

  let entry: Place | null;
  try {
    entry = await loadPlace(slug, view, view);
  } catch (error) {
    const retry = localePath(lang, withQuery(routes.place(slug), { election: election?.key }));
    return <PlaceError lang={lang} error={error} retryHref={retry} />;
  }
  if (!entry) notFound();
  const detail = await placeDetail(slug);
  const isSeat = entry.kind === "assembly" || entry.kind === "lok-sabha";

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      {entry.kind === "assembly" && <AssemblyPage lang={lang} place={entry.place} election={election} />}
      {entry.kind === "lok-sabha" && <LokSabhaPage lang={lang} place={entry.place} election={election} />}
      {(entry.kind === "municipality" || entry.kind === "corporation" || entry.kind === "panchayat") && (
        <LocalBodyPage lang={lang} kind={entry.kind} place={entry.place} />
      )}
      {detail && <JsonLd type={isSeat ? "Place" : "GovernmentOrganization"} name={placeFullName(detail)[lang]} url={siteUrl(localePath(lang, routes.place(slug)))} />}
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
