import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsOf } from "@/components/layout";
import { PlaceError } from "@/components/sections/places";
import { SourceView } from "@/components/sections/records";
import { liveCopy } from "@/data/live-copy";
import { recordCopy } from "@/data/records";
import { loadSourceRecord, type LiveSourceRecord } from "@/lib/api";
import { pageAsOf } from "@/lib/api/as-of";
import { isSourceHash } from "@/lib/api/slugs";
import { isLang, localePath } from "@/lib/i18n";
import { describe, pageMeta } from "@/lib/page-meta";
import { routes } from "@/lib/routes";

type Params = PageProps<"/[lang]/source/[id]">["params"];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, id } = await params;
  if (!isLang(lang) || !isSourceHash(id)) return {};
  const record = await loadSourceRecord(id).catch(() => null);
  if (!record) return {};
  const title = describe(record.title[lang], recordCopy.title[lang]);
  return pageMeta({ lang, path: routes.record(id), title, description: describe(record.title[lang], record.kind[lang], record.issuer[lang], recordCopy.intro[lang]) });
}

/**
 * 21 Source record, route /source/[12-character hash], from GET /records/{hash12}; "Used on" counts the records
 * that cite it.
 */
export default async function SourcePage({ params }: { params: Params }) {
  const { lang, id } = await params;
  if (!isLang(lang) || !isSourceHash(id)) notFound();

  let record: LiveSourceRecord | null;
  try {
    record = await loadSourceRecord(id);
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, routes.record(id))} />;
  }
  if (!record) notFound();

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <SourceView lang={lang} record={record} usedOn={record.citedBy > 0 ? liveCopy.source.records(record.citedBy, lang) : null} />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
