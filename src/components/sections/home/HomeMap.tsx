"use client";

import { useRef, useState } from "react";
import { KeralaMap } from "@/components/art";
import { isLiveDistrict, type DistrictSlug } from "@/data";
import { useMapConfig, usePinch } from "@/hooks";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { DistrictCard } from "./DistrictCard";
import { OpenMap } from "./OpenMap";
import { PromptCard } from "./PromptCard";
import type { HomeMapProps } from "./home.types";
import { OPEN_AT } from "./pinch-zoom";

/**
 * Figma div.chmap: the Kerala map with the prompt card, or the tapped district's card, beside it. While the public map
 * is switched on, Ernakulam opens its real map in the same place instead (#113).
 */
export function HomeMap({ lang, className }: HomeMapProps) {
  const [selected, setSelected] = useState<DistrictSlug | null>(null);
  const config = useMapConfig();
  const open = !!config?.enabled && selected === "ernakulam";
  const drawing = useRef<SVGSVGElement>(null);

  // Spreading two fingers on a district does what a tap on it does. Only with the map on: otherwise a pinch zooms the page.
  usePinch(drawing, !!config?.enabled && !open, {
    onPinch: ({ total, x, y }) => {
      const district = total >= OPEN_AT && document.elementFromPoint(x, y)?.closest<SVGElement>("[data-district]");
      if (district) setSelected(district.dataset.district as DistrictSlug);
      return !!district;
    },
  });

  if (open) {
    return (
      <div className={cn("w-full max-w-143 desk:h-133", className)}>
        <OpenMap lang={lang} config={config} onClose={() => setSelected(null)} />
      </div>
    );
  }

  return (
    <div className={cn("relative flex w-full max-w-143 flex-col items-center gap-6 desk:block desk:h-133", className)}>
      <KeralaMap
        ref={drawing}
        label={t(lang, "map.label")}
        districtLabel={(slug) => t(lang, `district.${slug}.name`)}
        selected={selected}
        onSelect={setSelected}
        className={cn("desk:absolute desk:top-25 desk:left-2", config?.enabled && "touch-pan-x touch-pan-y")}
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
