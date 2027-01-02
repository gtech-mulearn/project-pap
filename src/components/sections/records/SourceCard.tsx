import Link from "next/link";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { textLang } from "@/lib/text";
import { KindChip, OlaBoard, OlaTag } from "./OlaBoard";
import type { SourceCardProps } from "./records.types";

/** Figma V6/Source card (ola leaf), on 16, 19 and 20: the document a figure comes from, opening its source page (21). */
export function SourceCard({ lang, record, className }: SourceCardProps) {
  return (
    <OlaBoard className={className}>
      <KindChip label={record.kind[lang]} />
      <p lang={textLang(record.title[lang], lang)} className="mt-2 text-row-title">{record.title[lang]}</p>
      <p className="mt-1 text-row-meta text-copy">{record.issuer[lang]}</p>
      {record.recordId && <OlaTag code={record.recordId} className="mt-3" />}
      <Link href={localePath(lang, routes.record(record.id))} className="mt-2 block w-fit text-button text-ola-ink hover:underline">
        {t(lang, "records.view")}
      </Link>
    </OlaBoard>
  );
}
