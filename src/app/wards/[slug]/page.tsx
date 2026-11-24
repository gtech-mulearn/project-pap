import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { site } from "@/data/site";
import { getWard } from "@/data/places";
import { WardView } from "@/components/sections/place/WardView";

type WardPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: WardPageProps): Promise<Metadata> {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const ward = getWard(slug);
  return ward ? { title: `${ward.name[lang]} · ${site.name[lang]}` } : {};
}

/**
 * B – Places → 07 Ward, route /wards/[slug] (already linked from 01 Home, 02 Search and 05 Municipality).
 * Only Ward 12 (Kalamassery Municipality) has data; other wards return 404 until available.
 */
export default async function WardPage({ params }: WardPageProps) {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const ward = getWard(slug);
  if (!ward) notFound();

  return <WardView lang={lang} ward={ward} />;
}
