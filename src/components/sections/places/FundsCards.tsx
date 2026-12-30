import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Glyph } from "@/components/art/Glyph";
import type { FundsCardsProps } from "./places.types";

/** Figma 07/08 funds cards: one per published figure, each with its "?" mark when it awaits verification. */
export function FundsCards({ lang, rows, className }: FundsCardsProps) {
  return (
    <ul className={cn("grid grid-cols-2 gap-2.5", className)}>
      {rows.map((row, i) => (
        <li key={row.id} className="relative flex min-h-30 flex-col gap-1 rounded-md border-2 border-border bg-card p-3.5">
          {i === 0 && (
            <Glyph name="jackfruit" size={50} className="pointer-events-none absolute -top-10 right-6" />
          )}
          <span className="pr-7 text-row-meta text-muted-foreground">{row.label[lang]}</span>
          <span className="text-stat-phone leading-tight font-bold desk:text-stat">{row.value[lang]}</span>
          {row.awaitingVerification && (
            <span
              role="img"
              aria-label={t(lang, "placePage.verify")}
              title={t(lang, "placePage.verify")}
              className="absolute top-3 right-3 flex size-6 items-center justify-center rounded-full border-2 border-border bg-verify text-xs font-bold"
            >
              ?
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
