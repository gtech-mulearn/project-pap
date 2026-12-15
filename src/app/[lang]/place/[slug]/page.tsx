import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AssemblyPage, LocalBodyPage, LokSabhaPage, PlaceError } from "@/components/sections/places";
import type { Place } from "@/data/places";
import { findPlaceBySlug, getPlace, loadPlace, localizeFact } from "@/lib/api";
import { isLang, localePath, t } from "@/lib/i18n";

type Params = Promise<{ lang: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const item = await findPlaceBySlug(slug).catch(() => null);
  const detail = item ? await getPlace(item.id).catch(() => null) : null;
  return detail ? { title: `${localizeFact(detail.name)[lang]} · ${t(lang, "site.name")}` } : {};
}

/**
 * Places, route /place/[slug] (API slugs; Lok Sabha seats end in "-lok-sabha"), from the PAP API:
 * assembly seat → 05 (or 11 while its local bodies are not loaded), Lok Sabha → 06,
 * municipality → 07, corporation → 08, grama panchayat → 09 (12 for missing sections).
 * Unknown slug → 404; the API failing → ApiErrorState, never sample data.
 */
export default async function PlacePage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();

  let entry: Place | null;
  try {
    entry = await loadPlace(slug);
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, `/place/${slug}`)} />;
  }
  if (!entry) notFound();

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      {entry.kind === "assembly" && <AssemblyPage lang={lang} place={entry.place} />}
      {entry.kind === "lok-sabha" && <LokSabhaPage lang={lang} place={entry.place} />}
      {(entry.kind === "municipality" || entry.kind === "corporation" || entry.kind === "panchayat") && (
        <LocalBodyPage lang={lang} kind={entry.kind} place={entry.place} />
      )}
    </main>
  );
}
