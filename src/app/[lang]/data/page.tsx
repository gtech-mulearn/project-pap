import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DataView } from "@/components/sections/data/DataView";
import { isLang, t } from "@/lib/i18n";
import { pageMeta } from "@/lib/page-meta";
import { routes } from "@/lib/routes";

type Params = PageProps<"/[lang]/data">["params"];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return pageMeta({ lang, path: routes.data, title: t(lang, "data.title"), description: t(lang, "data.summary") });
}

/** Open data, route /data (English) and /ml/data (Malayalam): how to use the public API (#138). */
export default async function DataPage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <DataView lang={lang} />
    </main>
  );
}
