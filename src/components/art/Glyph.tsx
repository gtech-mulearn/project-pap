import Image from "next/image";
import { cn } from "@/lib/utils";
import type { GlyphProps } from "./art.types";

/**
 * A glyph from the V6 set (Figma page "Glyphs, icons and placement"). Decorative: hidden from screen readers and
 * off the tab order (accessibility README 2). Sits on the data it means; the caller places it.
 * shortcut: static SVG; the tap animation needs the Lottie files, which are not in needed/ yet.
 */
export function Glyph({ name, size, height = size, className }: GlyphProps) {
  return (
    <Image
      src={`/art/glyphs/${name}.svg`}
      alt=""
      aria-hidden="true"
      width={size}
      height={height}
      unoptimized
      className={cn("pointer-events-none select-none", className)}
    />
  );
}
