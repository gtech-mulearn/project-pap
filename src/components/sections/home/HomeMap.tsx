"use client";

import { useEffect, useRef, useState } from "react";
import { KeralaMap } from "@/components/art";
import { isLiveDistrict, type DistrictSlug } from "@/data";
import { useDoubleTap, useMapConfig, usePinch, useTapOutside } from "@/hooks";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { DistrictCard } from "./DistrictCard";
import { OpenMap } from "./OpenMap";
import { PromptCard } from "./PromptCard";
import type { HomeMapProps } from "./home.types";
import { OPEN_AT } from "./pinch-zoom";

/**
 * Figma div.chmap: the Kerala map with the prompt card, or the tapped district's card, beside it. While the public map
 * is switched on, Ernakulam opens its real map in the same place (#113): choose it and pinch, or double-tap it.
 */
export function HomeMap({ lang, className }: HomeMapProps) {
  const [selected, setSelected] = useState<DistrictSlug | null>(null);
  const [opened, setOpened] = useState(false);
  const { config, reread } = useMapConfig(opened);
  const canOpen = (slug: string | null | undefined) => !!config?.enabled && slug === "ernakulam";
  // Switched off while open: it closes, and stays closed if it is switched on again.
  if (opened && config && !config.enabled) setOpened(false);
  const open = opened && !!config?.enabled;
  const isDoubleTap = useDoubleTap();
  const drawing = useRef<SVGSVGElement>(null);

  function close() {
    setOpened(false);
    setSelected(null);
  }

  function choose(slug: DistrictSlug) {
    setSelected(slug);
    if (isDoubleTap(slug) && canOpen(slug)) setOpened(true);
  }

  useTapOutside("[data-district], [data-map-card]", () => {
    if (!open) setSelected(null);
  });

  // Back from the opened map: if the focus was on one of its buttons, now gone, it returns to the district. It is then on
  // the whole page, or on <main> in Safari, which does not focus a clicked button.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open && document.activeElement?.contains(drawing.current)) drawing.current?.querySelector<SVGElement>('[data-district="ernakulam"]')?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);

  // Spreading two fingers opens the chosen district, or else the one under them. Only with the map on: otherwise a pinch
  // zooms the page.
  usePinch(drawing, !!config?.enabled && !open, {
    onPinch: ({ total, x, y }) => {
      if (total < OPEN_AT) return false;
      const under = document.elementFromPoint(x, y)?.closest<SVGElement>("[data-district]")?.dataset.district as DistrictSlug | undefined;
      const district = canOpen(selected) ? selected : under;
      if (!district) return false;
      setSelected(district);
      setOpened(canOpen(district));
      return true;
    },
  });

  if (open) {
    return (
      <div className={cn("w-full max-w-143 desk:h-133", className)}>
        <OpenMap lang={lang} config={config} onStale={reread} onClose={close} />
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
        onSelect={choose}
        className={cn("select-none desk:absolute desk:top-25 desk:left-2", config?.enabled && "touch-pan-x touch-pan-y")}
      />
      <div data-map-card aria-live="polite" className={cn("desk:absolute", selected ? "desk:top-33 desk:left-69" : "desk:top-53 desk:left-67")}>
        {selected ? (
          <DistrictCard key={selected} lang={lang} slug={selected} live={isLiveDistrict(selected)} onLookInside={canOpen(selected) ? () => setOpened(true) : undefined} />
        ) : (
          <PromptCard title={t(lang, "prompt.title")} body={t(lang, "prompt.body")} />
        )}
      </div>
    </div>
  );
}
