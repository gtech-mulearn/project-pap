import Image from "next/image";
import { cn } from "@/lib/utils";
import type { LandmarkProps } from "./art.types";

/** A district's landmark illustration (Figma Landmark/<code>, page Glyphs). Decorative: the caption names it. */
export function Landmark({ slug, className }: LandmarkProps) {
  return (
    <Image
      src={`/art/landmarks/${slug}.svg`}
      alt=""
      width={422}
      height={220}
      unoptimized
      className={cn("h-auto w-full", className)}
    />
  );
}
