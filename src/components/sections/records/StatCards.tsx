import Link from "next/link";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { StatCardsProps } from "./records.types";

/** Figma div.nstats (16, 19, 20): figure cards with a gold label, the "?" when the figure awaits verification. */
export function StatCards({ lang, cards, className }: StatCardsProps) {
  return (
    <ul className={cn("grid grid-cols-2 gap-2.5", className)}>
      {cards.map((card) => (
        <li key={card.id} className="relative flex min-h-21.5 flex-col justify-center gap-0.5 rounded-md border-2 border-border bg-card px-3.5 py-3">
          <span className="pr-7 text-caption font-bold text-emphasis">{card.label}</span>
          <span className="text-stat-phone leading-tight font-bold desk:text-stat-card">{card.value}</span>
          {card.source && (
            <Link href={card.source.href} aria-label={card.source.label} className="w-fit py-1 text-row-meta underline underline-offset-4">
              {t(lang, "records.source")}
            </Link>
          )}
          {card.awaitingVerification && (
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
