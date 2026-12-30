import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsOf } from "@/components/layout";
import { PlaceError } from "@/components/sections/places";
import { PromiseView } from "@/components/sections/records";
import { loadPromise, type LivePromise } from "@/lib/api";
import { pageAsOf } from "@/lib/api/as-of";
import { isApiPersonId } from "@/lib/api/slugs";
import { isLang, localePath } from "@/lib/i18n";
import { describe, pageMeta } from "@/lib/page-meta";
import { routes } from "@/lib/routes";

type Params = PageProps<"/[lang]/candidate/[slug]/manifesto/[promise]">["params"];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug, promise } = await params;
  if (!isLang(lang)) return {};
  if (!isApiPersonId(decodeURIComponent(slug))) return {};
  const entry = await loadPromise(decodeURIComponent(slug), decodeURIComponent(promise)).catch(() => null);
  return entry
    ? pageMeta({
        lang,
        path: routes.promise(decodeURIComponent(slug), decodeURIComponent(promise)),
        title: entry.promise.title[lang],
        description: describe(entry.promise.title[lang], entry.person?.name[lang], entry.front?.[lang], entry.promise.statusLabel[lang], entry.source?.[lang]),
      })
    : {};
}

/** 18 Promise, route /candidate/[pap-person:…]/manifesto/[promise ID], from GET /promises/{id}. */
export default async function PromisePage({ params }: { params: Params }) {
  const { lang, slug, promise } = await params;
  const personId = decodeURIComponent(slug);
  const promiseId = decodeURIComponent(promise);
  if (!isLang(lang)) notFound();
  if (!isApiPersonId(personId)) notFound();

  let entry: LivePromise | null;
  try {
    entry = await loadPromise(personId, promiseId);
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, routes.promise(personId, promiseId))} />;
  }
  if (!entry) notFound();

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <PromiseView lang={lang} entry={entry} />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
