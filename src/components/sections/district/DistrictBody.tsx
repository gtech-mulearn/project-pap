"use client";

import { useDistrict } from "@/hooks";
import { toGlanceValues } from "@/lib/district";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { GlancePanel } from "./GlancePanel";
import { PlacePanel } from "./PlacePanel";
import { PlaceRows } from "./PlaceRows";
import { TermPicker } from "./TermPicker";
import type { DistrictSectionProps } from "./district.types";

/** Figma div#dBody.wrap: the term picker, the place panels and the glance panel, then the sample-data note. */
export function DistrictBody({ lang, slug, className }: DistrictSectionProps) {
  const { data: district } = useDistrict(slug);
  if (!district) return null;

  const name = t(lang, `district.${slug}.name`);

  return (
    <div className={cn("mx-auto mt-11 box-content max-w-page px-5 desk:mt-18.5 desk:px-4", className)}>
      <TermPicker lang={lang} districtName={name} />
      <div className="mt-4 flex flex-col gap-6 desk:mt-4.5 desk:flex-row desk:items-start">
        <GlancePanel
          lang={lang}
          values={toGlanceValues(district.glance, name, lang)}
          className="shrink-0 desk:order-last desk:w-95"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <PlacePanel title={t(lang, "panel.lokSabha")}>
            <PlaceRows lang={lang} places={[district.lokSabha]} />
          </PlacePanel>
          <PlacePanel title={t(lang, "panel.assembly")}>
            <PlaceRows lang={lang} places={district.assembly} scroll />
          </PlacePanel>
          <PlacePanel title={t(lang, "panel.corporation")}>
            <PlaceRows lang={lang} places={district.corporations} />
          </PlacePanel>
        </div>
      </div>
      <p className="mt-3.25 text-row-meta text-muted-foreground">{t(lang, "district.sample")}</p>
    </div>
  );
}
