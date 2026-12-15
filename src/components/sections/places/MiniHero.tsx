"use client";

import { useState } from "react";
import { DistrictArt } from "@/components/art";
import { Button } from "@/components/ui";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { MiniHeroProps } from "./places.types";

/** Figma 06-09, 11, 12 boxed hero: the district's nets in a rounded frame with a gold rule; a tap hauls the nets. */
export function MiniHero({ lang, className }: MiniHeroProps) {
  const [hauling, setHauling] = useState(false);

  return (
    <div className={cn("relative h-50 overflow-hidden rounded-xl border-2 border-border desk:h-75.75", className)}>
      <Button
        variant="plain"
        size="fill"
        aria-label={t(lang, "district.artLabel")}
        onClick={() => setHauling(true)}
        className="absolute inset-0 -outline-offset-4"
      >
        <DistrictArt
          hauling={hauling}
          onHaulEnd={() => setHauling(false)}
          className="absolute top-6 left-1/2 w-90 -translate-x-[43%] desk:top-11 desk:w-162"
        />
      </Button>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-2.5 bg-gold-rule" />
    </div>
  );
}
