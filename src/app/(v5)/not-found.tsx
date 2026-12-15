import type { Metadata } from "next";
import { getLang } from "@/lib/get-lang";
import { site } from "@/data/site";
import { notFoundCopy } from "@/data/not-found";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { NotFoundState } from "@/components/not-found/NotFoundState";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return { title: `${notFoundCopy.pageName[lang]} | ${site.name[lang]}`, robots: { index: false } };
}

/**
 * Global 404: unknown URLs and every notFound() call without a closer not-found.tsx.
 * The root layout renders no header (each page renders its own), so this page renders SiteHeader like the inner pages.
 */
export default async function NotFound() {
  const lang = await getLang();

  return (
    <>
      <SiteHeader lang={lang} variant="page" phoneTitle={notFoundCopy.pageName[lang]} />
      <NotFoundState lang={lang} variant="page" />
    </>
  );
}
