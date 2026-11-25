import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { routes } from "@/lib/routes";
import { site } from "@/data/site";
import { getPlaceFunds, pickYear } from "@/data/funds";
import { FundsView } from "@/components/sections/funds/FundsView";

type PlaceFundsPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ year?: string | string[] }>;
};

export async function generateMetadata({ params }: PlaceFundsPageProps): Promise<Metadata> {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const page = getPlaceFunds(slug);
  return page ? { title: `${page.title[lang]} · ${site.name[lang]}` } : {};
}

/**
 * F – Funds and debt → 19 Local body funds and debt, route /places/[slug]/funds?year=… (linked from 05's "Funds and debt ›").
 * Only Kalamassery Municipality has data; other local bodies (e.g. Kunnukara, linked from 23) return 404.
 * An unknown ?year= shows the newest year.
 */
export default async function PlaceFundsPage({ params, searchParams }: PlaceFundsPageProps) {
  const [{ slug }, { year }, lang] = await Promise.all([params, searchParams, getLang()]);
  const page = getPlaceFunds(slug);
  if (!page) notFound();

  return <FundsView lang={lang} page={page} year={pickYear(page, year)} yearHref={(y) => routes.placeFunds(slug, y)} />;
}
