import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlaceError } from "@/components/sections/places";
import { PromiseView } from "@/components/sections/records";
import { previewPromise } from "@/data/records-preview";
import { loadPromise, type LivePromise } from "@/lib/api";
import { isApiPersonId } from "@/lib/api/slugs";
import { isLang, localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";

type Params = Promise<{ lang: string; slug: string; promise: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug, promise } = await params;
  if (!isLang(lang)) return {};
  const sample = previewPromise(decodeURIComponent(slug), decodeURIComponent(promise));
  if (sample) return { title: `${sample.promise.title[lang]} · ${t(lang, "site.name")}` };
  if (!isApiPersonId(decodeURIComponent(slug))) return {};
  const entry = await loadPromise(decodeURIComponent(slug), decodeURIComponent(promise)).catch(() => null);
  return entry ? { title: `${entry.promise.title[lang]} · ${t(lang, "site.name")}` } : {};
}

/**
 * 18 Promise, route /candidate/[pap-person:…]/manifesto/[promise ID], from GET /promises/{id}.
 * In `npm run dev` only, the Figma sample promises (/candidate/mla/manifesto/…) preview the page: data/records-preview.ts.
 */
export default async function PromisePage({ params }: { params: Params }) {
  const { lang, slug, promise } = await params;
  const personId = decodeURIComponent(slug);
  const promiseId = decodeURIComponent(promise);
  if (!isLang(lang)) notFound();
  const sample = previewPromise(personId, promiseId);
  if (sample) {
    return (
      <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
        <PromiseView lang={lang} entry={sample} />
      </main>
    );
  }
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
    </main>
  );
}
