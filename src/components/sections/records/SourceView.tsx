import { recordCopy } from "@/data/records";
import { formatDate } from "@/lib/dates";
import { localePath, t } from "@/lib/i18n";
import { KindChip, OlaBoard, OlaTag } from "./OlaBoard";
import { RecordShell } from "./RecordShell";
import { WhatMark } from "./WhatMark";
import type { SourceViewProps } from "./records.types";

/**
 * Desktop and Phone · 21 / 21a / 21b Source record (Figma 595:111101, 595:112045, 595:113011): the official document
 * on the ola board (kind, title, issuer, reference, dates, how many records cite it, the original) and what "?" means.
 * Facts and the button render only when the API has them.
 */
export function SourceView({ lang, record, usedOn }: SourceViewProps) {
  const facts = [
    record.issued && { label: recordCopy.issued[lang], value: formatDate(record.issued, lang) },
    record.added && { label: recordCopy.added[lang], value: formatDate(record.added, lang) },
    usedOn && { label: recordCopy.usedOn[lang], value: usedOn },
  ].filter((f) => !!f);

  return (
    <RecordShell
      lang={lang}
      trail={[{ label: t(lang, "records.home"), href: localePath(lang, "/") }, { label: recordCopy.title[lang] }]}
      eyebrow={recordCopy.eyebrow[lang]}
      title={recordCopy.title[lang]}
      summary={recordCopy.intro[lang]}
    >
      <div className="mt-6 max-w-160">
        <OlaBoard>
          <KindChip label={record.kind[lang]} />
          <h2 className="mt-3 text-[24px] leading-tight font-bold desk:text-record-title">{record.title[lang]}</h2>
          <p className="mt-2 text-body text-muted-foreground">{record.issuer[lang]}</p>
          {record.recordId && <OlaTag code={record.recordId} className="mt-4" />}
          {facts.length > 0 && (
            <dl className="mt-4 grid grid-cols-2 gap-2 desk:grid-cols-3">
              {facts.map((f) => (
                <div key={f.label} className="rounded-md border border-line bg-card px-3 py-3">
                  <dt className="text-xs font-bold text-muted-foreground">{f.label}</dt>
                  <dd className="mt-1 text-row-title">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {record.url && (
            <a
              href={record.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-4 text-button text-card hover:opacity-90"
            >
              {recordCopy.openOriginal[lang]} <span aria-hidden="true">↗</span>
              <span className="sr-only">{recordCopy.newTab[lang]}</span>
            </a>
          )}
        </OlaBoard>
        <WhatMark lang={lang} className="-mt-3.5" />
      </div>
    </RecordShell>
  );
}
