import { Glyph } from "@/components/art";
import { Card } from "@/components/ui";
import { FundTable } from "@/components/rows/FundTable";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { formatPaise } from "@/lib/api/format";
import { cn } from "@/lib/utils";
import { MP_FUND, fundName, meterShare } from "@/lib/person/fund-summary";
import type { FundMeterProps } from "./people.types";

/**
 * Figma div.meter.pop (13d, 14d): one fund for one year. The amount is what was allocated; the fill is the share
 * sanctioned, or released for MPLADS (meterShare). The table below says all four amounts in words, so the bar itself
 * is hidden from screen readers.
 */
export function FundMeter({ lang, fund, missing, glyph = false }: FundMeterProps) {
  const share = meterShare(fund);
  const mplads = fund.fund.group === MP_FUND;
  const headline = fund.amounts.find((amount) => amount.paise !== null);
  const name = fundName(fund, lang);

  return (
    <Card asChild className="gap-2.5 rounded-sm px-4 py-4 desk:px-3.5">
      <li>
        <div className="flex items-baseline justify-between gap-3 text-row-title">
          <h3>{name}</h3>
          {headline && headline.paise !== null && (
            <span className="flex shrink-0 items-center gap-1.5">
              {formatPaise(headline.paise, lang)}
              {headline.awaiting && <VerifyMark lang={lang} />}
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
        <FundTable lang={lang} name={name} amounts={fund.amounts} asOf={fund.asOf} missing={missing} termTotal={mplads} />
      </li>
    </Card>
  );
}
