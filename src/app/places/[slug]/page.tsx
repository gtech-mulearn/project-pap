import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { site } from "@/data/site";
import { getPlace } from "@/data/places";
import { AssemblyConstituencyView } from "@/components/sections/place/AssemblyConstituencyView";
import { MunicipalityView } from "@/components/sections/place/MunicipalityView";

type PlacePageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PlacePageProps): Promise<Metadata> {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const entry = getPlace(slug);
  return entry ? { title: `${entry.place.name[lang]} · ${site.name[lang]}` } : {};
}

/**
 * B – Places, route /places/[slug]: renders the screen for the kind of place.
 * - Assembly constituency → 04 (Kalamassery).
 * - Municipality → 05 (Kalamassery Municipality).
 * Places without data (other constituencies, other municipalities, panchayats) return 404 until built.
 */
export default async function PlacePage({ params }: PlacePageProps) {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const entry = getPlace(slug);
  if (!entry) notFound();

  switch (entry.kind) {
    case "assembly":
      return <AssemblyConstituencyView lang={lang} place={entry.place} />;
    case "municipality":
      return <MunicipalityView lang={lang} place={entry.place} />;
  }
}
