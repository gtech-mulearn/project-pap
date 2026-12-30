import { BounceLetters } from "@/components/effects";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { Glyph } from "@/components/art/Glyph";
import type { PlaceTitleProps } from "./places.types";

/** Figma 06-12 heading: the kind of place in gold capitals, the name (letters hop under the cursor), then a summary. */
export function PlaceTitle({ lang, eyebrow, title, titleAwaiting, summary, glyph, children }: PlaceTitleProps) {
  return (
    <div className="mt-5 desk:mt-6">
      <p className="text-chip text-emphasis uppercase">{eyebrow}</p>
      <h1 className="mt-1 flex flex-wrap items-center gap-x-4 text-place-title-phone desk:text-place-title">
        <BounceLetters text={title} />
        {titleAwaiting && <VerifyMark lang={lang} />}
        {glyph && <Glyph name={glyph} size={68} className="size-11 desk:size-17" />}
      </h1>
      {summary && <p className="mt-3 max-w-150 text-lead text-copy desk:mt-4">{summary}</p>}
      {children}
    </div>
  );
}
