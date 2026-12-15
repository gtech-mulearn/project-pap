import { recordCopy } from "@/data/records";
import { Glyph } from "@/components/sections/places/Glyph";
import { cn } from "@/lib/utils";
import type { WhatMarkProps } from "./records.types";

/** Figma V6/What the ? means (21): the "?" explained, the kannadi perched on its corner. */
export function WhatMark({ lang, className }: WhatMarkProps) {
  return (
    <section className={cn("relative flex gap-3 border-2 border-dashed border-border bg-card p-4 desk:p-5", className)}>
      <Glyph name="kannadi" size={54} className="pointer-events-none absolute -top-8.5 right-3" />
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-border bg-avatar-ml text-base font-bold"
      >
        ?
      </span>
      <div>
        <h2 className="text-row-title">{recordCopy.verifyTitle[lang]}</h2>
        <p className="mt-2 text-body text-copy">{recordCopy.verifyText[lang]}</p>
      </div>
    </section>
  );
}
