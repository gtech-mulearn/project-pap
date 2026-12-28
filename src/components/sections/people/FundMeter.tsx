import { Glyph } from "@/components/art";
import { Card } from "@/components/ui";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { formatPaise, pick } from "@/lib/api/format";
import { formatDate } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { MP_FUND, meterShare } from "@/lib/person/fund-summary";
import type { FundMeterProps } from "./people.types";

/**
 * Figma div.meter.pop (13d, 14d): one fund for one year. The amount is what was allocated; the fill is the share
 * sanctioned, or released for MPLADS (meterShare). The line below says the figures in words, so the bar itself is
 * hidden from screen readers.
 */
export function FundMeter({ lang, fund, glyph = false }: FundMeterProps) {
  const share = meterShare(fund);
  const mplads = fund.fund.group === MP_FUND;
  const headline = fund.allocatedPaise ?? fund.sanctionedPaise;
  const figures = [
    fund.allocatedPaise !== null &&
      (mplads
        ? // MPLADS: a running total for the term, never a year's figure.
          fund.asOf
          ? t(lang, "person.mp_allocated_so_far", { amount: formatPaise(fund.allocatedPaise, lang), date: formatDate(fund.asOf, lang) })
          : t(lang, "person.mp_allocated_so_far_undated", { amount: formatPaise(fund.allocatedPaise, lang) })
        : t(lang, "person.amount_allocated", { amount: formatPaise(fund.allocatedPaise, lang) })),
    fund.sanctionedPaise !== null && t(lang, "person.amount_sanctioned", { amount: formatPaise(fund.sanctionedPaise, lang) }),
    fund.releasedPaise !== null && t(lang, "person.amount_released", { amount: formatPaise(fund.releasedPaise, lang) }),
  ].filter(Boolean);

  return (
    <Card asChild className="gap-2.5 rounded-sm px-4 py-4 desk:px-3.5">
      <li>
        <div className="flex items-baseline justify-between gap-3 text-row-title">
          <h3>{mplads ? t(lang, "person.mplads") : pick(fund.fund.name, lang)}</h3>
          {headline !== null && (
            <span className="flex shrink-0 items-center gap-1.5">
              {formatPaise(headline, lang)}
              {fund.awaiting && <VerifyMark lang={lang} />}
            </span>
          )}
        </div>
        <div className="relative mt-6">
          {glyph && share !== null && (
            // The jackfruit sits where the fill ends (Figma perch-run, top -40).
            <span className="absolute -top-10 -translate-x-3/4" style={{ left: `${share}%` }}>
              <Glyph name="jackfruit" size={46} />
            </span>
          )}
          <div aria-hidden="true" className="h-3.5 overflow-hidden rounded-full border-2 border-border bg-meter-track">
            {share !== null && (
              // MPLADS fills green for money released (Figma 14d); the other funds gold for money sanctioned (13d).
              <div className={cn("h-full", mplads ? "bg-status-bar-done" : "bg-meter-fill")} style={{ width: `${share}%` }} />
            )}
          </div>
        </div>
        {figures.length > 0 && <p className="text-row-meta text-muted-foreground">{figures.join(" · ")}</p>}
      </li>
    </Card>
  );
}
