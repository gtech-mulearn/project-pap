import Image from "next/image";
import { cn } from "@/lib/utils";
import { Glyph } from "./Glyph";
import type { PersonSkyProps } from "./art.types";

// Figma div.art.sky (595:69644): the drawing group is 171.6 × 62.3; each layer's box is in % of that group.
const LAYERS = [
  { src: "sky-cloud-1", left: 0, top: 17.95, width: 24.48, height: 27.59 },
  { src: "sky-cloud-2", left: 48.09, top: 56.24, width: 17.48, height: 19.71 },
  { src: "sky-birds", left: 11.65, top: 91.47, width: 18.07, height: 8.53 },
  { src: "sky-sun", left: 75.73, top: 0, width: 24.27, height: 63.46 },
  { src: "sky-sun-core", left: 80.52, top: 11.56, width: 14.68, height: 40.34 },
] as const;

/**
 * The sky over a person's header (Figma div.skyw), with the kathakali glyph perched on its corner.
 * Custom: an illustration. Desktop 204 × 130 beside the contact card; full width and 110 tall on a phone.
 */
export function PersonSky({ className }: PersonSkyProps) {
  return (
    <div aria-hidden="true" className={cn("relative h-27.5 w-full desk:h-32.5 desk:w-51", className)}>
      <div className="absolute inset-0 overflow-hidden rounded-art border-2 border-border bg-glance">
        <div className="absolute top-2.5 left-1/2 h-15.5 w-43 -translate-x-1/2 desk:left-3.5 desk:translate-x-0">
          {LAYERS.map((layer) => (
            <span
              key={layer.src}
              className="absolute"
              style={{
                left: `${layer.left}%`,
                top: `${layer.top}%`,
                width: `${layer.width}%`,
                height: `${layer.height}%`,
              }}
            >
              <Image src={`/art/person/${layer.src}.svg`} alt="" fill unoptimized />
            </span>
          ))}
        </div>
      </div>
      <Glyph name="kathakali" size={70} className="absolute -right-2 -bottom-2.5" />
    </div>
  );
}
