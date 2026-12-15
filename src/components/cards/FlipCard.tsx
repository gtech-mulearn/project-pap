import { cn } from "@/lib/utils";
import type { FlipCardProps } from "./cards.types";

const FACE = "absolute inset-0 block backface-hidden";

/**
 * A piece that turns over in true 3D (rotateY) between two faces, e.g. the "8" sign on a glance card (04 → 04b).
 * Custom: shadcn has no flip primitive; this only draws, so the button around it owns the pressed state.
 */
export function FlipCard({
  front,
  back,
  flipped,
  className,
  style,
}: FlipCardProps) {
  return (
    <span
      data-slot="flip-card"
      className={cn("block perspective-near", className)}
      style={style}
    >
      <span
        data-slot="flip-card-inner"
        className={cn(
          "relative block size-full transition-transform duration-flip ease-flip transform-3d",
          flipped && "rotate-y-180",
        )}
      >
        <span data-face="front" className={FACE}>
          {front}
        </span>
        <span data-face="back" className={cn(FACE, "rotate-y-180")}>
          {back}
        </span>
      </span>
    </span>
  );
}
