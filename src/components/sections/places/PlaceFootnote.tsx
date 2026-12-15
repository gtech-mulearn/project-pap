import Link from "next/link";
import { localePath, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { PlaceFootnoteProps } from "./places.types";

/** Figma div.cfoot (06-12): what the figures are, what "?" means, and the About / Why / Design system links. */
export function PlaceFootnote({ lang, className }: PlaceFootnoteProps) {
  return (
    <footer className={cn("mt-14 border-t-2 border-dashed border-line pt-6 text-note", className)}>
      <p>
        {t(lang, "placePage.footerNote")}{" "}
        <span
          aria-hidden="true"
          className="inline-flex size-5.5 items-center justify-center rounded-full border-2 border-border bg-avatar-ml align-middle text-xs font-bold"
        >
          ?
        </span>{" "}
        {t(lang, "placePage.footerMark")}
      </p>
      <p className="mt-3 flex flex-wrap gap-4 font-bold">
        <Link href={localePath(lang, "/about")} className="hover:underline">
          {t(lang, "footer.about")}
        </Link>
        <Link href={localePath(lang, "/why")} className="hover:underline">
          {t(lang, "footer.why")}
        </Link>
        <Link href={localePath(lang, "/design-system")} className="hover:underline">
          {t(lang, "footer.designSystem")}
        </Link>
      </p>
    </footer>
  );
}
