import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { TermPillProps } from "./places.types";

/**
 * Figma div.tsel: "Term" and the term this page shows.
 * shortcut: the records are for the current term only, so the pill names it and opens no menu (05t, 06t, 07t are
 * the States section); make it a TermPicker-style popover once the API serves earlier terms per page.
 */
export function TermPill({ lang, term, className }: TermPillProps) {
  return (
    <p className={cn("flex items-center gap-3 desk:gap-2", className)}>
      <span className="text-chip text-muted-foreground">{t(lang, "placePage.term")}</span>
      <span className="inline-flex min-h-12 items-center rounded-full border-2 border-border bg-card px-4 text-button shadow-hard-xs">
        {term}
      </span>
    </p>
  );
}
