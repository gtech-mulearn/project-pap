import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { routes } from "@/lib/routes";
import { site } from "@/data/site";
import { getPersonFunds, pickYear } from "@/data/funds";
import { FundsView } from "@/components/sections/funds/FundsView";

type PersonFundsPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ year?: string | string[] }>;
};

export async function generateMetadata({ params }: PersonFundsPageProps): Promise<Metadata> {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const page = getPersonFunds(slug);
  return page ? { title: `${page.title[lang]} · ${site.name[lang]}` } : {};
}

/**
 * F – Funds and debt → 18 MLA funds and 24 MP fund, route /candidate/[slug]/funds?year=… (linked from the "MLA funds"
 * tile on 08 and the "MP fund" tile on 09). Only the MLA and the MP have funds data; other people return 404.
 * An unknown ?year= shows the newest year.
 */
export default async function PersonFundsPage({ params, searchParams }: PersonFundsPageProps) {
  const [{ slug }, { year }, lang] = await Promise.all([params, searchParams, getLang()]);
  const page = getPersonFunds(slug);
  if (!page) notFound();

  return <FundsView lang={lang} page={page} year={pickYear(page, year)} yearHref={(y) => routes.personFunds(slug, y)} />;
}
