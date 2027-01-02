"use client";

import { useState } from "react";
import { Glyph } from "@/components/art/Glyph";
import type { RecordStatus } from "@/lib/api";
import { noneInLang } from "@/lib/api/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { PromiseRow } from "./PromiseRow";
import type { ManifestoPromisesProps } from "./records.types";

const fills: Record<RecordStatus, string> = {
  done: "bg-status-done",
  going: "bg-status-going",
  idle: "bg-status-idle",
  stalled: "bg-status-stalled",
};

/**
 * Figma V6/Promise status bar, Status legend and the promise rows (17). Each segment's width is its share of the
 * promises; tapping a segment or its legend entry shows only the promises with that status (tap again for all).
 */
export function ManifestoPromises({ lang, title, total, counts, rows, hrefs }: ManifestoPromisesProps) {
  const [filter, setFilter] = useState<RecordStatus | null>(null);
  const shown = filter ? rows.filter((row) => row.status === filter) : rows;
  const toggle = (status: RecordStatus) => setFilter((on) => (on === status ? null : status));

  return (
    <>
      <section className="mt-6">
        <h2 className="text-section-title">{title}</h2>
        <div className="relative mt-12">
          <Glyph name="sadya" size={96} height={58} className="pointer-events-none absolute -top-12.5 right-2 w-20 desk:w-24" />
          <div role="group" aria-label={t(lang, "records.manifesto.bar")} className="flex h-13.5 overflow-hidden rounded-md border-2 border-border shadow-[4px_5px_0_var(--border)]">
            {counts.map((c, i) => (
              <button
                key={c.status}
                type="button"
                aria-pressed={filter === c.status}
                onClick={() => toggle(c.status)}
                style={{ flexGrow: c.count }}
                className={cn(
                  "min-w-9 basis-0 text-segment font-bold hover:brightness-95",
                  fills[c.status],
                  i > 0 && "border-l-2 border-border",
                  filter && filter !== c.status && "opacity-40",
                )}
              >
                <span className="sr-only">{c.label[lang]} </span>
                {c.count}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          {counts.map((c) => (
            <button key={c.status} type="button" aria-pressed={filter === c.status} onClick={() => toggle(c.status)} className="flex items-center gap-1.5 text-button hover:underline">
              <span aria-hidden="true" className={cn("size-3.5 rounded-bar border border-border", fills[c.status])} />
              {c.label[lang]} {c.count}
            </button>
          ))}
          <small className="text-note text-muted-foreground">· {t(lang, "records.manifesto.tap")}</small>
        </div>
        <p className="mt-4 text-note text-muted-foreground">{t(lang, "records.manifesto.note")}</p>
      </section>
      <section className="mt-7.5">
        <h2 className="text-section-title">
          {t(lang, "records.manifesto.promises")} <span className="text-muted-foreground">({total})</span>
        </h2>
        {/* Read from every row, not only those of the status chosen. */}
        {noneInLang(rows.map((row) => row.titleLangs), lang) && (
          <p className="mt-4 text-note text-muted-foreground">{t(lang, "person.promises_untranslated")}</p>
        )}
        <ul className="mt-4 flex flex-col gap-2.5">
          {shown.map((row) => (
            <li key={row.id}>
              <PromiseRow lang={lang} row={row} href={hrefs[row.id]} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
