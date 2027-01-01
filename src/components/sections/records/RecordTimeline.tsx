import Link from "next/link";
import { Glyph } from "@/components/art/Glyph";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { textLang } from "@/lib/text";
import { KindChip } from "./OlaBoard";
import type { RecordTimelineProps } from "./records.types";

/** Figma V6/Record timeline (18): the official records behind a promise on a gold line, each opening its source (21). */
export function RecordTimeline({ lang, records }: RecordTimelineProps) {
  return (
    <div className="relative mt-12">
      <Glyph name="sadya" size={84} height={50} className="pointer-events-none absolute -top-12.5 right-0 max-desk:hidden" />
      <span aria-hidden="true" className="absolute top-4 bottom-4 left-2 w-1 rounded-full bg-linear-to-b from-icon-accent to-kasavu-edge" />
      <ol className="flex flex-col gap-2.5">
        {records.map((record) => (
          <li key={record.id} className="relative pl-6">
            <span aria-hidden="true" className="absolute top-4 left-0 size-5 rounded-full border-3 border-border bg-card" />
            <Link
              href={localePath(lang, routes.record(record.id))}
              className="block rounded-art border-2 border-border bg-paper p-3 hover:bg-accent desk:p-4"
            >
              <KindChip label={record.kind[lang]} />
              <span lang={textLang(record.title[lang], lang)} className="mt-2 block text-row-title">{record.title[lang]}</span>
              <span className="mt-1 block text-row-meta text-muted-foreground">{record.issuer[lang]}</span>
              {record.recordId && (
                <code className="mt-2 inline-block rounded-bar bg-code px-1.5 font-mono text-mono font-bold">{record.recordId}</code>
              )}
              <span className="mt-2 block text-button text-emphasis">{t(lang, "records.view")}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
