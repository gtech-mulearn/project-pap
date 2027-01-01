import Link from "next/link";
import { ReaderLinks } from "@/components/reader";
import { ChangesLink } from "@/components/sections/changes/ChangesLink";
import { localePath, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { PlaceFootnoteProps } from "./places.types";

/** Figma div.cfoot (06-12): what the figures are, what "?" means, the About link and "Report an error". */
export function PlaceFootnote({ lang, className, recordId, changesId }: PlaceFootnoteProps) {
  return (
    <footer className={cn("mt-14 border-t-2 border-dashed border-line pt-6 text-note", className)}>
      <p>
        {t(lang, "placePage.footerNote")}{" "}
        <span
          aria-hidden="true"
          className="inline-flex size-5.5 items-center justify-center rounded-full border-2 border-border bg-verify align-middle text-xs font-bold"
        >
          ?
        </span>{" "}
        {t(lang, "placePage.footerMark")}
      </p>
      <p className="mt-3 flex flex-wrap gap-4 font-bold">
        <Link href={localePath(lang, "/about")} className="py-1 hover:underline">
          {t(lang, "footer.about")}
        </Link>
        {changesId && <ChangesLink lang={lang} id={changesId} />}
        {/* Why this exists (02) and Design system (23) come back when those V6 pages are built. */}
      </p>
      <ReaderLinks lang={lang} recordId={recordId} className="mt-3" />
    </footer>
  );
}
