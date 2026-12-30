import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsOf } from "@/components/layout";
import { PlaceError } from "@/components/sections/places";
import { PromiseView } from "@/components/sections/records";
import { loadPromiseById, type LivePromise } from "@/lib/api";
import { pageAsOf } from "@/lib/api/as-of";
import { isLang, localePath } from "@/lib/i18n";
import { describe, pageMeta } from "@/lib/page-meta";
import { routes } from "@/lib/routes";

type Params = PageProps<"/[lang]/promise/[id]">["params"];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, id } = await params;
  if (!isLang(lang)) return {};
  const entry = await loadPromiseById(decodeURIComponent(id)).catch(() => null);
  return entry
    ? pageMeta({
        lang,
        path: routes.promiseById(decodeURIComponent(id)),
        title: entry.promise.title[lang],
        description: describe(entry.promise.title[lang], entry.issuer?.name[lang], entry.promise.statusLabel[lang], entry.source?.[lang]),
      })
    : {};
}

/** 18 Promise at its own address, route /promise/[promise ID], from GET /promises/{id}: a party's, front's or person's. */
export default async function PromiseByIdPage({ params }: { params: Params }) {
  const { lang, id } = await params;
  const promiseId = decodeURIComponent(id);
  if (!isLang(lang)) notFound();

  let entry: LivePromise | null;
  try {
    entry = await loadPromiseById(promiseId);
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, routes.promiseById(promiseId))} />;
  }
  if (!entry) notFound();

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <PromiseView lang={lang} entry={entry} />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
