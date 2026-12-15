import type { AnimationEvent } from "react";
import { cn } from "@/lib/utils";
import { ArtLayers } from "./ArtLayers";
import type { DistrictArtProps } from "./art.types";
import { ERNAKULAM_HERO } from "./district-art.geometry";
import { JumpingFish } from "./JumpingFish";

const HAUL = { arm1: "animate-art-net-haul", arm2: "animate-art-net-haul", arm3: "animate-art-net-haul" };

/** Figma div#dArt (595:43783): Chinese fishing nets at Fort Kochi, with birds, waves and dipping nets; a tap hauls the nets, then fish jump. */
export function DistrictArt({ hauling, onHaulEnd, className }: DistrictArtProps) {
  function onAnimationEnd(event: AnimationEvent<SVGSVGElement>) {
    // The haul ends when the last fish is back in the water.
    if (event.animationName === "art-fish-jump" && (event.target as Element).hasAttribute("data-last")) onHaulEnd();
  }

  return (
    <svg
      viewBox={`0 0 ${ERNAKULAM_HERO.width} ${ERNAKULAM_HERO.height}`}
      aria-hidden="true"
      focusable="false"
      onAnimationEnd={onAnimationEnd}
      className={cn("overflow-visible", className)}
    >
      <ArtLayers scene={ERNAKULAM_HERO} classes={hauling ? HAUL : undefined} />
      {hauling && <JumpingFish />}
    </svg>
  );
}
