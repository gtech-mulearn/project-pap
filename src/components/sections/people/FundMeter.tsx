import { Glyph } from "@/components/art";
import { Card } from "@/components/ui";
import { formatPaise, pick } from "@/lib/api/format";
import { t } from "@/lib/i18n";
import { sanctionedShare } from "@/lib/person/fund-summary";
import type { FundMeterProps } from "./people.types";

/**
 * Figma div.meter.pop (13d): one fund for one year. The amount is what was allocated; the gold fill is the share
 * sanctioned. The line below says the figures in words, so the bar itself is hidden from screen readers.
 */
export function FundMeter({ lang, fund, glyph = false }: FundMeterProps) {
  const share = sanctionedShare(fund);
  const headline = fund.allocatedPaise ?? fund.sanctionedPaise;
  const figures = [
    fund.allocatedPaise !== null && t(lang, "person.amount_allocated", { amount: formatPaise(fund.allocatedPaise, lang) }),
    fund.sanctionedPaise !== null && t(lang, "person.amount_sanctioned", { amount: formatPaise(fund.sanctionedPaise, lang) }),
    fund.releasedPaise !== null && t(lang, "person.amount_released", { amount: formatPaise(fund.releasedPaise, lang) }),
  ].filter(Boolean);

  return (
    <Card asChild className="gap-2.5 rounded-sm px-4 py-4 desk:px-3.5">
      <li>
        <div className="flex items-baseline justify-between gap-3 text-row-title">
          <h3>{pick(fund.fund.name, lang)}</h3>
          {headline !== null && <span className="shrink-0">{formatPaise(headline, lang)}</span>}
        </div>
        <div className="relative mt-6">
          {glyph && share !== null && (
            // The jackfruit sits where the sanctioned share ends (Figma perch-run, top -40).
            <span className="absolute -top-10 -translate-x-3/4" style={{ left: `${share}%` }}>
              <Glyph name="jackfruit" size={46} />
            </span>
          )}
          <div aria-hidden="true" className="h-3.5 overflow-hidden rounded-full border-2 border-border bg-meter-track">
            {share !== null && <div className="h-full bg-meter-fill" style={{ width: `${share}%` }} />}
          </div>
        </div>
        {figures.length > 0 && <p className="text-row-meta text-muted-foreground">{figures.join(" · ")}</p>}
      </li>
    </Card>
  );
}
