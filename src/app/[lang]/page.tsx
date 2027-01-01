import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QueryProvider } from "@/components/providers";
import { ReportFooter } from "@/components/reader";
import { HomeHero, HomeMap } from "@/components/sections/home";
import { isLang, t } from "@/lib/i18n";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? pageMeta({ lang, path: "/", description: t(lang, "home.lead") }) : {};
}

/** Desktop · 01 · Home · search first (Figma 595:20290). Static: one page per language at build time. */
export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();

  return (
    <QueryProvider>
      <main id="main" tabIndex={-1} className="flex-1 pt-10 pb-16 desk:pt-24">
        <div className="mx-auto box-content flex max-w-page flex-col items-center gap-12 px-4 min-[768px]:px-5 desk:px-4 desk:flex-row desk:items-center desk:justify-between desk:gap-0">
          <div className="w-full desk:w-151.5">
            <HomeHero lang={lang} />
          </div>
          <HomeMap lang={lang} className="desk:relative desk:-top-9" />
        </div>
        <ReportFooter lang={lang} />
      </main>
    </QueryProvider>
  );
}
