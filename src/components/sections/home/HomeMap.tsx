"use client";

import { useState } from "react";
import { KeralaMap } from "@/components/art";
import { isLiveDistrict, type DistrictSlug } from "@/data";
import { useMapConfig } from "@/hooks";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { DistrictCard } from "./DistrictCard";
import { OpenMap } from "./OpenMap";
import { PromptCard } from "./PromptCard";
import type { HomeMapProps } from "./home.types";

/**
 * Figma div.chmap: the Kerala map with the prompt card, or the tapped district's card, beside it. While the public map
 * is switched on, Ernakulam opens its real map in the same place instead (#113).
 */
export function HomeMap({ lang, className }: HomeMapProps) {
  const [selected, setSelected] = useState<DistrictSlug | null>(null);
  const config = useMapConfig();

  if (config?.enabled && selected === "ernakulam") {
    return (
      <div className={cn("w-full max-w-143 desk:h-133", className)}>
        <OpenMap lang={lang} config={config} onClose={() => setSelected(null)} />
      </div>
    );
  }

  return (
    <div className={cn("relative flex w-full max-w-143 flex-col items-center gap-6 desk:block desk:h-133", className)}>
      <KeralaMap
        label={t(lang, "map.label")}
        districtLabel={(slug) => t(lang, `district.${slug}.name`)}
        selected={selected}
        onSelect={setSelected}
        className="desk:absolute desk:top-25 desk:left-2"
      />
      <div aria-live="polite" className={cn("desk:absolute", selected ? "desk:top-33 desk:left-69" : "desk:top-53 desk:left-67")}>
        {selected ? (
          <DistrictCard key={selected} lang={lang} slug={selected} live={isLiveDistrict(selected)} />
        ) : (
          <PromptCard title={t(lang, "prompt.title")} body={t(lang, "prompt.body")} />
        )}
      </div>
    </div>
  );
}
