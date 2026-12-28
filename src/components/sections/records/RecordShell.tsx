import { BounceLetters } from "@/components/effects";
import { Glyph } from "@/components/sections/places/Glyph";
import { InCharge } from "@/components/sections/places/InCharge";
import { PlaceCrumbs } from "@/components/sections/places/PlaceCrumbs";
import { PlaceFootnote } from "@/components/sections/places/PlaceFootnote";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { t } from "@/lib/i18n";
import type { RecordShellProps } from "./records.types";

/**
 * The frame of every V6 record page (Figma 16-21): back and breadcrumb, "In charge here", the gold eyebrow, the
 * giant title (letters hop under the cursor), the line under it, the page's content and the footnote.
 */
export function RecordShell({ lang, trail, chain, eyebrow, title, titleAwaiting, glyph, summary, preview, recordId, children }: RecordShellProps) {
  return (
    <div className="mx-auto box-content max-w-page px-5 pt-6 desk:px-4 desk:pt-12">
      {preview && (
        <p role="note" className="mb-4 w-fit rounded-md border-2 border-dashed border-border bg-secondary px-3 py-1.5 text-chip">
          {t(lang, "records.preview")}
        </p>
      )}
      <PlaceCrumbs lang={lang} trail={trail} />
      {chain && <InCharge lang={lang} rungs={chain} className="mt-4" />}
      <div className="mt-6 desk:mt-8">
        <p className="text-chip text-emphasis uppercase">{eyebrow}</p>
        {/* the browser sets "Drinking water pipeline, phase 1" ~10px wider than Figma: borrow the side padding, only where a margin lies beyond it */}
        <h1 className="mt-1 flex flex-wrap items-center gap-x-4 text-place-title-phone desk:text-place-title min-[1272px]:-mr-4">
          <BounceLetters text={title} />
          {titleAwaiting && <VerifyMark lang={lang} />}
          {glyph && <Glyph name={glyph} size={150} className="size-17 desk:-my-5 desk:size-37.5" />}
        </h1>
        {summary && <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-lead wrap-anywhere text-copy">{summary}</div>}
      </div>
      {children}
      <PlaceFootnote lang={lang} recordId={recordId} />
    </div>
  );
}
