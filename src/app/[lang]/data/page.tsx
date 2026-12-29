import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DataView } from "@/components/sections/data/DataView";
import { pageAlternates } from "@/lib/alternates";
import { apiBaseUrl } from "@/lib/api/client";
import { isLang, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";

type Params = Promise<{ lang: string }>;

// The API's address is read when the page is opened: the Docker image is built without it.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return { title: `${t(lang, "data.title")} · ${t(lang, "site.name")}`, alternates: pageAlternates(lang, routes.data) };
}

/** Open data, route /data (English) and /ml/data (Malayalam): how to use the public API (#138). */
export default async function DataPage({ params }: { params: Params }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <DataView lang={lang} api={apiBaseUrl()} />
    </main>
  );
}
