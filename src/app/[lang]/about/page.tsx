import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AboutView } from "@/components/sections/about/AboutView";
import { pageAlternates } from "@/lib/alternates";
import { isLang, t } from "@/lib/i18n";

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return { title: `${t(lang, "footer.about")} · ${t(lang, "site.name")}`, alternates: pageAlternates(lang, "/about") };
}

/** Desktop and Phone · 22 About, route /about (English) and /ml/about (Malayalam). */
export default async function AboutPage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <AboutView lang={lang} />
    </main>
  );
}
