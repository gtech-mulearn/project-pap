import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsOf, JsonLd } from "@/components/layout";
import { AssemblyPage, earlierTerm, LocalBodyPage, LokSabhaPage, PlaceError } from "@/components/sections/places";
import { liveCopy } from "@/data/live-copy";
import type { Place } from "@/data/places";
import { siteUrl } from "@/lib/alternates";
import { electionView, findPlaceBySlug, getPlace, loadPlace, localizeFact } from "@/lib/api";
import { officeRole } from "@/lib/api/adapters/common";
import { pageAsOf } from "@/lib/api/as-of";
import { localize } from "@/lib/api/format";
import { findElection } from "@/lib/elections";
import { isLang, localePath, t } from "@/lib/i18n";
import { describe, pageMeta } from "@/lib/page-meta";
import { routes } from "@/lib/routes";

type Params = Promise<{ lang: string; slug: string }>;
type SearchParams = Promise<{ election?: string | string[] }>;

/** The place's name, the name with its kind ("Ernakulam Lok Sabha constituency") and who holds its own office now. */
async function placeFacts(slug: string) {
  const item = await findPlaceBySlug(slug).catch(() => null);
  const detail = item ? await getPlace(item.id).catch(() => null) : null;
  if (!detail) return null;
  const name = localizeFact(detail.name);
  const full = detail.type === "assembly_constituency" ? liveCopy.assemblyName(name) : detail.type === "lok_sabha_constituency" ? liveCopy.lokSabhaName(name) : name;
  return { name, full, holder: detail.representatives.find((r) => r.for_place.id === detail.id && r.is_current !== false) };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const place = await placeFacts(slug);
  if (!place) return {};
  const { name, full, holder } = place;
  return pageMeta({
    lang,
    path: routes.place(slug),
    title: name[lang],
    description: describe(full[lang], holder && `${officeRole(holder)[lang]}: ${localize(holder.person.name)[lang]}`, t(lang, "meta.place")),
  });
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
    const retry = localePath(lang, `/place/${slug}${election ? `?election=${election.key}` : ""}`);
    return <PlaceError lang={lang} error={error} retryHref={retry} />;
  }
  if (!entry) notFound();
  const facts = await placeFacts(slug);
  const isSeat = entry.kind === "assembly" || entry.kind === "lok-sabha";

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      {entry.kind === "assembly" && <AssemblyPage lang={lang} place={entry.place} election={election} />}
      {entry.kind === "lok-sabha" && <LokSabhaPage lang={lang} place={entry.place} election={election} />}
      {(entry.kind === "municipality" || entry.kind === "corporation" || entry.kind === "panchayat") && (
        <LocalBodyPage lang={lang} kind={entry.kind} place={entry.place} />
      )}
      {facts && <JsonLd type={isSeat ? "Place" : "GovernmentOrganization"} name={facts.full[lang]} url={siteUrl(localePath(lang, routes.place(slug)))} />}
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
