"use client";

import { useState } from "react";
import { DistrictArt, PalmArt } from "@/components/art";
import { Button } from "@/components/ui";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { MiniHeroProps } from "./places.types";

/**
 * Figma 06-09, 11, 12 boxed hero in a rounded frame with a gold rule: the nets of Ernakulam, or the palms for a place
 * elsewhere (#246). A tap hauls the nets, or drops a coconut.
 */
export function MiniHero({ lang, art, className }: MiniHeroProps) {
  const [playing, setPlaying] = useState(false);
  const stop = () => setPlaying(false);

  return (
    <div className={cn("relative h-50 overflow-hidden rounded-xl border-2 border-border desk:h-75.75", className)}>
      <Button
        variant="plain"
        size="fill"
        aria-label={t(lang, art === "nets" ? "district.artLabel" : "placePage.palm.label")}
        onClick={() => setPlaying(true)}
        className="absolute inset-0 -outline-offset-4"
      >
        {art === "nets" ? (
          <DistrictArt hauling={playing} onHaulEnd={stop} className="absolute top-6 left-1/2 w-90 -translate-x-[43%] desk:top-11 desk:w-162" />
        ) : (
          <PalmArt playing={playing} onPlayEnd={stop} className="absolute top-2 left-1/2 h-[calc(100%-1rem)] w-auto -translate-x-1/2" />
        )}
      </Button>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-2.5 bg-gold-rule" />
    </div>
  );
}
