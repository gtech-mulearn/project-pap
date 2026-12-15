import { cn } from "@/lib/utils";
import { ArtLayers } from "./ArtLayers";
import type { PlaceArtProps } from "./art.types";
import { COCONUT, SEAT_PALM } from "./place-art.geometry";

/** Figma 05 hero art: palms on sand with a turning sun, a drifting cloud and swaying crowns; a tap drops a coconut. */
export function PalmArt({ playing, onPlayEnd, className }: PlaceArtProps) {
  return (
    <svg
      viewBox={`0 0 ${SEAT_PALM.width} ${SEAT_PALM.height}`}
      aria-hidden="true"
      focusable="false"
      className={cn("overflow-visible", className)}
    >
      <ArtLayers scene={SEAT_PALM} />
      {playing && (
        <circle
          {...COCONUT}
          onAnimationEnd={onPlayEnd}
          className="animate-art-coconut-fall fill-art-coconut stroke-foreground"
          strokeWidth={5.19}
        />
      )}
    </svg>
  );
}
