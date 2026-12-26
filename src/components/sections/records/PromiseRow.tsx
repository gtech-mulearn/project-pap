import Link from "next/link";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { RecordBadge } from "./RecordBadge";
import type { PromiseRowProps } from "./records.types";

/** Figma V6/Promise row (17): topic chip, the promise, its status; opens the promise (18). */
export function PromiseRow({ lang, row, href }: PromiseRowProps) {
  return (
    <Link
      href={href}
      className="flex flex-wrap items-center gap-3 rounded-md border border-line bg-card px-3 py-3 hover:bg-accent desk:min-h-17.5 desk:px-4"
    >
      {row.topic && (
        <span className="shrink-0 rounded-sm bg-secondary px-2 py-1 text-[11px] font-bold uppercase">{row.topic[lang]}</span>
      )}
      <span className="flex min-w-0 flex-1 basis-48 flex-col gap-1.5">
        <span className="text-row-title">
          {row.title[lang]}
          {row.titleAwaiting && <> <VerifyMark lang={lang} /></>}
        </span>
        {row.evidence && <small className="text-row-meta text-muted-foreground">{row.evidence[lang]}</small>}
      </span>
      <RecordBadge status={row.status} label={row.statusLabel[lang]} className="ml-auto" />
    </Link>
  );
}
