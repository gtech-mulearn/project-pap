import { Glyph } from "@/components/art";
import { Badge, Card } from "@/components/ui";
import { t } from "@/lib/i18n";
import type { NiyamasabhaSectionProps } from "./people.types";

/**
 * Figma 13f div.p2: the Phase 2 notice. Niyamasabha activity (sittings, questions, answers) is not in the first launch
 * and the API has no such data, so the sample stats and questions below the notice in Figma are not shown: sample data
 * is never put next to a real person.
 */
export function NiyamasabhaSection({ lang }: NiyamasabhaSectionProps) {
  return (
    <Card tone="dashed" className="mt-6 flex-row flex-wrap items-center gap-x-4 gap-y-3 rounded-none bg-transparent px-4 py-3.5 desk:flex-nowrap">
      <Glyph name="chenda" size={56} className="shrink-0" />
      <Badge variant="ola" className="text-row-meta">
        {t(lang, "mla.phase_2_preview")}
      </Badge>
      <p className="w-full text-note text-muted-foreground desk:w-auto">{t(lang, "mla.this_is_a_phase_2_design")}</p>
    </Card>
  );
}
