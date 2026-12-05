import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { routes } from "@/lib/routes";
import { site } from "@/data/site";
import type { Place } from "@/data/places";
import { electionView, findPlaceBySlug, getPlace, loadPlace, localizeFact } from "@/lib/api";
// From lib, not the features barrel: the barrel also exports the ElectionFilter client component, which this page
// does not render and would otherwise ship to the browser.
import { findElection } from "@/lib/elections";
import { AssemblyConstituencyView } from "@/components/sections/place/AssemblyConstituencyView";
import { LocalBodyView } from "@/components/sections/place/LocalBodyView";
import { ApiErrorState } from "@/components/api/ApiErrorState";

/** Title only: the place's name from the (cached) place lookup and GET /places/{id}, not the whole page's data. */
export async function generateMetadata({ params }: PageProps<"/places/[slug]">): Promise<Metadata> {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const item = await findPlaceBySlug(slug).catch(() => null);
  const detail = item ? await getPlace(item.id).catch(() => null) : null;
  return detail ? { title: `${localizeFact(detail.name)[lang]} · ${site.name[lang]}` } : {};
}

/**
 * B – Places, route /places/[slug]: renders the screen for the kind of place, from the PAP API
 * (GET /places/{id}, its children, wards, composition, funds and loans; see lib/api/adapters/places.ts).
 * - Assembly constituency → 04 (e.g. /places/kalamassery).
 * - Lok Sabha constituency → 04 template, plain hero (/places/ernakulam-lok-sabha; not drawn in Figma).
 *   `?election=` (03 election filter, passed on from /browse) shows that election's MP or MLAs; ignored elsewhere.
 * - Municipality → 05; Corporation → 06; Grama panchayat → 23. All three use LocalBodyView.
 * A slug no place has → 404. The API failing → ApiErrorState (never sample data).
 */
export default async function PlacePage({ params, searchParams }: PageProps<"/places/[slug]">) {
  const [{ slug }, { election: electionValue }, lang] = await Promise.all([params, searchParams, getLang()]);
  const election = findElection(electionValue);
  let entry: Place | null;
  try {
    entry = await loadPlace(slug, electionView(election));
  } catch (error) {
    return <ApiErrorState lang={lang} error={error} retryHref={routes.place(slug, { election: election?.key })} />;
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
