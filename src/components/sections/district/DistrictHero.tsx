"use client";

import { useState } from "react";
import { DistrictArt } from "@/components/art";
import { Button } from "@/components/ui";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { DistrictHeroProps } from "./district.types";

/** Figma main band (595:43771): the full-width picture, a gold rule and an ink edge. Tap it to bring in the catch. */
export function DistrictHero({ lang, className }: DistrictHeroProps) {
  const [hauling, setHauling] = useState(false);

  return (
    <div className={cn("relative h-61.25 overflow-hidden border-b-3 border-border desk:h-135.75", className)}>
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
          className="absolute top-8.5 -left-12.75 w-132.5 desk:top-22.25 desk:left-1/2 desk:-ml-137 desk:w-296"
        />
      </Button>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-2.5 bg-gold-rule" />
    </div>
  );
}
