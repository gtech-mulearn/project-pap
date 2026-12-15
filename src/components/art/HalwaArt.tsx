import type { AnimationEvent } from "react";
import { cn } from "@/lib/utils";
import { ArtLayers } from "./ArtLayers";
import type { PlaceArtProps } from "./art.types";
import { KOZHIKODE_HALWA } from "./place-art.geometry";

const CUT = { slice: "animate-art-slice" };

/** Figma 04c hero art: the halwa stall on SM Street; the streaks rock and a tap cuts a slice. */
export function HalwaArt({ playing, onPlayEnd, className }: PlaceArtProps) {
  function onAnimationEnd(event: AnimationEvent<SVGSVGElement>) {
    if (event.animationName === "art-slice") onPlayEnd();
  }

  return (
    <svg
      viewBox={`0 0 ${KOZHIKODE_HALWA.width} ${KOZHIKODE_HALWA.height}`}
      aria-hidden="true"
      focusable="false"
      onAnimationEnd={onAnimationEnd}
      className={cn("overflow-visible", className)}
    >
      <ArtLayers scene={KOZHIKODE_HALWA} classes={playing ? CUT : undefined} />
    </svg>
  );
}
