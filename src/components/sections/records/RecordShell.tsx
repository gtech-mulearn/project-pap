import { BounceLetters } from "@/components/effects";
import { Glyph } from "@/components/art/Glyph";
import { InCharge } from "@/components/sections/places/InCharge";
import { PlaceCrumbs } from "@/components/sections/places/PlaceCrumbs";
import { PlaceFootnote } from "@/components/sections/places/PlaceFootnote";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { cn } from "@/lib/utils";
import type { RecordShellProps } from "./records.types";

/** The giant size suits a short title; a long one (works are named in whole sentences) steps down to keep to a few lines. */
function titleSize(title: string) {
  if (title.length <= 40) return "text-place-title-phone desk:text-place-title";
  if (title.length <= 80) return "text-person-name-phone font-bold desk:text-person-name";
  return "text-list-title-phone leading-tight font-bold tracking-[-0.02em] desk:text-list-title";
}

/**
 * The frame of every V6 record page (Figma 16-21): back and breadcrumb, "In charge here", the gold eyebrow, the
 * title (giant when short; letters hop under the cursor), the line under it, the page's content and the footnote.
 */
export function RecordShell({ lang, trail, chain, eyebrow, title, titleLang, titleAwaiting, glyph, summary, recordId, changesId, children }: RecordShellProps) {
  return (
    <div className="mx-auto box-content max-w-page px-5 pt-6 desk:px-4 desk:pt-12">
      <PlaceCrumbs lang={lang} trail={trail} />
      {chain && <InCharge lang={lang} rungs={chain} className="mt-4" />}
      <div className="mt-6 desk:mt-8">
        <p className="text-chip text-emphasis uppercase">{eyebrow}</p>
        {/* the browser sets "Drinking water pipeline, phase 1" ~10px wider than Figma: borrow the side padding, only where a margin lies beyond it */}
        <h1 className={cn("mt-1 flex flex-wrap items-center gap-x-4 min-[1272px]:-mr-4", titleSize(title))}>
          <BounceLetters text={title} lang={titleLang} />
          {titleAwaiting && <VerifyMark lang={lang} />}
          {glyph && <Glyph name={glyph} size={150} className="size-17 desk:-my-5 desk:size-37.5" />}
        </h1>
        {summary && <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-lead wrap-anywhere text-copy">{summary}</div>}
      </div>
      {children}
      <PlaceFootnote lang={lang} recordId={recordId} changesId={changesId} />
    </div>
  );
}
