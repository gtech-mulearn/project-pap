import { Glyph } from "@/components/sections/places/Glyph";
import { formatPaise } from "@/lib/api/format";
import { t } from "@/lib/i18n";
import type { FundBarsProps } from "./records.types";

/**
 * Figma V6/Funds and debt bars (20): one row per fund, its bar's length against the largest figure of the year,
 * the amount and what it is (received, sanctioned, allocated). The jackfruit runs at the end of the longest bar.
 */
export function FundBars({ lang, bars }: FundBarsProps) {
  const max = Math.max(...bars.map((b) => b.paise), 1);
  const longest = bars.findIndex((b) => b.paise === max);

  return (
    <ul className="mt-8 flex flex-col gap-4 desk:gap-2.5">
      {bars.map((bar, i) => (
        <li key={bar.id} className="grid grid-cols-[1fr_128px] items-center gap-x-4 gap-y-1.5 desk:grid-cols-[208px_1fr_160px]">
          <span className="col-span-2 text-row-title desk:col-span-1">{bar.fund[lang]}</span>
          <span className="relative h-4 rounded-full border-2 border-border bg-card max-desk:col-start-1">
            <span className="block h-full rounded-full bg-status-done" style={{ width: `${(bar.paise / max) * 100}%` }} />
            {i === longest && (
              <span className="pointer-events-none absolute -top-10 left-full -ml-5.75">
                <Glyph name="jackfruit" size={46} className="max-w-none" />
              </span>
            )}
          </span>
          <span className="flex items-center justify-end gap-1.5 text-chip whitespace-nowrap">
            {formatPaise(bar.paise, lang)} {bar.verb[lang]}
            {bar.awaitingVerification && (
              <span
                role="img"
                aria-label={t(lang, "placePage.verify")}
                title={t(lang, "placePage.verify")}
                className="flex size-5 items-center justify-center rounded-full border-2 border-border bg-avatar-ml text-[11px] font-bold"
              >
                ?
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
