import { useId } from "react";
import type { GlanceKind } from "@/components/art";
import { Card } from "@/components/ui";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { GlanceCard } from "./GlanceCard";
import type { GlancePanelProps } from "./district.types";

const KINDS: readonly GlanceKind[] = ["people", "papers", "bag", "hand"];

/** Figma aside.panel: "{district} at a glance", four cards that flip to their breakdown. */
export function GlancePanel({ lang, values, className }: GlancePanelProps) {
  const id = useId();

  return (
    <Card tone="glance" role="region" aria-labelledby={id} className={cn("px-4.5 pt-4.75 pb-5", className)}>
      <h2 id={id} className="text-panel-title">
        {t(lang, "glance.title", { name: values.district })}
      </h2>
      <p className="mt-3 ml-0.75 text-badge text-glance-foreground">{t(lang, "glance.hint")}</p>
      <div className="mt-0.5 grid grid-cols-2 gap-2.5">
        {KINDS.map((kind) => (
          <GlanceCard key={kind} lang={lang} kind={kind} values={values} />
        ))}
      </div>
      {values.mpFundsNote && (
        <p className="mt-3 ml-0.75 text-badge text-glance-foreground">
          {t(lang, "glance.funds.mpLead")} · {values.mpFundsNote}
        </p>
      )}
    </Card>
  );
}
