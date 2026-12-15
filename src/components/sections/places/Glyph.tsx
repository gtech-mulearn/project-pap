import Image from "next/image";
import type { GlyphProps } from "./places.types";

/** A V6 glyph (page "Glyphs, icons and placement"): decorative, so hidden from screen readers. */
export function Glyph({ name, size, height = size, className }: GlyphProps) {
  return (
    <Image
      src={`/art/glyphs/${name}.svg`}
      alt=""
      aria-hidden="true"
      width={size}
      height={height}
      unoptimized
      className={className}
    />
  );
}
