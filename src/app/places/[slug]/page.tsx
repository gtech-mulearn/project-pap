import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { routes } from "@/lib/routes";
import { site } from "@/data/site";
import type { Place } from "@/data/places";
import { loadPlace } from "@/lib/api/adapters/places";
import { AssemblyConstituencyView } from "@/components/sections/place/AssemblyConstituencyView";
import { LocalBodyView } from "@/components/sections/place/LocalBodyView";
import { ApiErrorState } from "@/components/api/ApiErrorState";

type PlacePageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PlacePageProps): Promise<Metadata> {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const entry = await loadPlace(slug).catch(() => null);
  return entry ? { title: `${entry.place.name[lang]} · ${site.name[lang]}` } : {};
}

/**
 * B – Places, route /places/[slug]: renders the screen for the kind of place, from the PAP API
 * (GET /places/{id}, its children, wards, composition, funds and loans; see lib/api/adapters/places.ts).
 * - Assembly constituency → 04 (e.g. /places/kalamassery).
 * - Lok Sabha constituency → 04 template, plain hero (/places/ernakulam-lok-sabha; not drawn in Figma).
 * - Municipality → 05; Corporation → 06; Grama panchayat → 23. All three use LocalBodyView.
 * A slug no place has → 404. The API failing → ApiErrorState (never sample data).
 */
export default async function PlacePage({ params }: PlacePageProps) {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  let entry: Place | null;
  try {
    entry = await loadPlace(slug);
  } catch (error) {
    return <ApiErrorState lang={lang} error={error} retryHref={routes.place(slug)} />;
  }
  if (!entry) notFound();

  switch (entry.kind) {
    case "assembly":
      return <AssemblyConstituencyView lang={lang} place={entry.place} />;
    case "lok-sabha":
      // Same 04 template; plain hero card (photo only for an assembly constituency)
      return <AssemblyConstituencyView lang={lang} place={entry.place} withPhoto={false} />;
    case "municipality":
    case "corporation":
    case "panchayat":
      return <LocalBodyView lang={lang} place={entry.place} />;
  }
}
