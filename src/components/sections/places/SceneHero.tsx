"use client";

import { useState } from "react";
import { HalwaArt } from "@/components/art";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { SceneHeroProps } from "./places.types";

/** A 4-point spark, as drawn around the hero art. */
function Spark({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 28.69 28.69" aria-hidden="true" className={cn("pointer-events-none absolute animate-art-sparkle max-desk:hidden", className)}>
      <path d="M14.35 0L17.21 11.48L28.69 14.35L17.21 17.21L14.35 28.69L11.48 17.21L0 14.35L11.48 11.48Z" />
    </svg>
  );
}

/**
 * Figma 04c hero band: a full-width picture with a gold rule and an ink edge, as on the district page. Tapping it cuts a
 * slice of halwa.
 */
export function SceneHero({ label, className }: SceneHeroProps) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className={cn("relative h-61.25 overflow-hidden border-b-3 border-border desk:h-135.75", className)}>
      <Spark className="top-26.25 left-1/2 -ml-135.25 size-2.25 fill-spark-gold" />
      <Spark className="top-40 left-1/2 ml-123.25 size-7.25 fill-spark-red" />
      <Button
        variant="plain"
        size="fill"
        aria-label={label}
        onClick={() => setPlaying(true)}
        className="absolute inset-0 -outline-offset-4"
      >
        <HalwaArt
          playing={playing}
          onPlayEnd={() => setPlaying(false)}
          className="absolute top-17.75 left-3.75 w-90 desk:top-29.75 desk:left-1/2 desk:-ml-115 desk:w-230"
        />
      </Button>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-2.5 bg-gold-rule" />
    </div>
  );
}
