import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { formatDate } from "@/lib/dates";
import { site } from "@/data/site";
import { getRecord, recordCopy as copy, usedOn, type SourceRecord } from "@/data/records";
import { liveCopy } from "@/data/live-copy";
import { routes } from "@/lib/routes";
import { isSourceHash } from "@/lib/api/slugs";
import { loadSourceRecord } from "@/lib/api/adapters/source";
import { ApiErrorState } from "@/components/api/ApiErrorState";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { Block } from "@/components/ui/Block";
import { Fact } from "@/components/ui/Fact";
import { RecordCard } from "@/components/ui/RecordCard";
import { VerifyMark } from "@/components/ui/VerifyMark";

type SourcePageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: SourcePageProps): Promise<Metadata> {
  const [{ id }, lang] = await Promise.all([params, getLang()]);
  const record = isSourceHash(id) ? await loadSourceRecord(id).catch(() => null) : getRecord(id);
  return record ? { title: `${copy.title[lang]} · ${site.name[lang]}` } : {};
}

/**
 * G – Trust and help → T7 Record detail: 20 Source record, route /source/[id] (go:20 from 08–19, 22, 24).
 * Desktop (≥1024): Figma 194:13827 (EN) / 194:13978 (ML) — Main px 160, pt 28, pb 64, gap 32.
 * Phone (<1024):   Figma 194:13912 (EN) / 194:14063 (ML) — Main px 16, pt 16, pb 32, gap 20.
 * No chain (opened from many pages); breadcrumb "Home › Source record". Owner decisions G-1 … G-10 (PROJECT_PROGRESS):
 * the card is not a link and has no "View" here; facts and the button render only when their data exists.
 * A 12-character hash (/source/a1fb2bafad0a, as the API's facts cite) is read from GET /api/v1/records/{hash12};
 * "Used on" then counts the records that cite it. Other IDs are the Figma sample records in data/records.ts.
 */
export default async function SourcePage({ params }: SourcePageProps) {
  const [{ id }, lang] = await Promise.all([params, getLang()]);
  let record: SourceRecord | undefined;
  let usedOnText: string | null = null;
  if (isSourceHash(id)) {
    try {
      const live = await loadSourceRecord(id);
      if (live) {
        record = live;
        if (live.citedBy > 0) usedOnText = liveCopy.source.records(live.citedBy, lang);
      }
    } catch (error) {
      return <ApiErrorState lang={lang} error={error} retryHref={routes.record(id)} />;
    }
  } else {
    record = getRecord(id);
    const pages = record ? usedOn(record.id) : 0;
    if (pages > 0) usedOnText = pages === 1 ? copy.page[lang] : copy.pages[lang].replace("{n}", String(pages));
  }
  if (!record) notFound();

  const facts = [
    record.issued && { label: copy.issued[lang], value: formatDate(record.issued, lang) },
    record.added && { label: copy.added[lang], value: formatDate(record.added, lang) },
    usedOnText && { label: isSourceHash(id) ? liveCopy.source.usedBy[lang] : copy.usedOn[lang], value: usedOnText },
  ].filter((f) => !!f);

  return (
    <>
      <SiteHeader lang={lang} variant="page" phoneTitle={copy.title[lang]} />
      <Breadcrumb
        lang={lang}
        trail={[{ label: copy.title }]}
        lastUpdated={record.added && copy.lastUpdated[lang].replace("{date}", formatDate(record.added, lang))}
      />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        <div className="flex w-full flex-col items-start gap-2">
          <p className="t-label w-full text-label">{copy.eyebrow[lang]}</p>
          <h1 className="t-h2 w-full text-ink">{copy.title[lang]}</h1>
          <p className="t-body w-full text-body">{copy.intro[lang]}</p>
        </div>

        <Block>
          <RecordCard kind={record.kind[lang]} title={record.title[lang]} issuer={record.issuer[lang]} recordId={record.recordId} />
          {/* Facts wrap: desktop gap 12 / 24, phone 12 / 16 (as on 13 and 17) */}
          {facts.length > 0 && (
            <div className="flex w-full flex-wrap content-start items-start gap-x-4 gap-y-3 desktop:gap-x-6">
              {facts.map((f) => (
                <Fact key={f.label} label={f.label} value={f.value} />
              ))}
            </div>
          )}
          {/* Figma's button is a fixed 120 px and clips the label; it hugs the label here (min 120, h 46, px 20). */}
          {record.url && (
            <a
              href={record.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-[46px] min-w-[120px] shrink-0 items-center justify-center gap-2 rounded-pill bg-inverse px-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
            >
              <span className="t-strong whitespace-nowrap text-on-inverse">{copy.openOriginal[lang]}</span>
              <Image src="/assets/icons/arrow.svg" alt="" width={16} height={16} unoptimized className="shrink-0" />
            </a>
          )}
        </Block>

        <Block title={copy.verifyTitle[lang]}>
          <div className="flex w-full items-start gap-3">
            <VerifyMark />
            <p className="t-body min-w-px flex-1 text-body">{copy.verifyText[lang]}</p>
          </div>
        </Block>
      </main>
    </>
  );
}
