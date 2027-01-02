"use client";

import { useState } from "react";
import { DistrictArt, PalmArt } from "@/components/art";
import { Button } from "@/components/ui";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { MiniHeroProps } from "./places.types";

/**
 * Figma 05-09, 11, 12 hero as a low band (#247): the nets or the palms, whole, in a rounded frame with a gold rule.
 * A tap hauls the nets, or drops a coconut.
 */
export function MiniHero({ lang, art, className }: MiniHeroProps) {
  const [playing, setPlaying] = useState(false);
  const stop = () => setPlaying(false);
  const artClass = "absolute top-1 left-1/2 h-[calc(100%-0.75rem)] w-auto -translate-x-1/2";

  return (
    <div className={cn("relative h-24 overflow-hidden rounded-xl border-2 border-border desk:h-40", className)}>
      <Button
        variant="plain"
        size="fill"
        aria-label={t(lang, art === "nets" ? "district.artLabel" : "placePage.palm.label")}
        onClick={() => setPlaying(true)}
        className="absolute inset-0 -outline-offset-4"
      >
        {art === "nets" ? (
          <DistrictArt hauling={playing} onHaulEnd={stop} className={artClass} />
        ) : (
          <PalmArt playing={playing} onPlayEnd={stop} className={artClass} />
        )}
      </Button>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-2.5 bg-gold-rule" />
    </div>
  );
}
