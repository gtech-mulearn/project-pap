"use client";

import type { KeyboardEvent } from "react";
import { DISTRICTS } from "@/data";
import { cn } from "@/lib/utils";
import type { KeralaMapProps } from "./art.types";
import { DISTRICT_SHAPES, MAP_VIEWBOX } from "./kerala-map.geometry";

/**
 * Figma V6/Kerala map (583:16703). Custom: an SVG illustration whose districts are the controls,
 * which no shadcn primitive covers. Each district is a keyboard-reachable button.
 */
export function KeralaMap({ label, districtLabel, selected, onSelect, className, ref }: KeralaMapProps) {
  const pin = selected ? DISTRICT_SHAPES[selected] : null;

  function onKeyDown(event: KeyboardEvent<SVGPathElement>, slug: (typeof DISTRICTS)[number]["slug"]) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(slug);
    }
  }

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
      width={MAP_VIEWBOX.width}
      height={MAP_VIEWBOX.height}
      role="group"
      aria-label={label}
      className={cn("overflow-visible", className)}
    >
      {DISTRICTS.map(({ slug }) => (
        <path
          key={slug}
          data-district={slug}
          d={DISTRICT_SHAPES[slug].d}
          role="button"
          tabIndex={0}
          aria-label={districtLabel(slug)}
          aria-pressed={selected === slug}
          onClick={() => onSelect(slug)}
          onKeyDown={(event) => onKeyDown(event, slug)}
          strokeWidth={1.17618}
          strokeLinejoin="round"
          className={cn(
            "cursor-pointer stroke-card outline-none focus-visible:stroke-foreground focus-visible:stroke-2",
            selected === slug ? "fill-selected" : "fill-map-land",
          )}
        />
      ))}
      <image href="/art/kerala-map-labels.svg" width={MAP_VIEWBOX.width} height={MAP_VIEWBOX.height} className="pointer-events-none" />
      {pin && (
        <g aria-hidden="true" transform={`translate(${pin.x - 10} ${pin.y - 29})`} className="pointer-events-none">
          <path
            d="M10 29C10 29 20 18 20 10C20 7.34784 18.9464 4.8043 17.0711 2.92893C15.1957 1.05357 12.6522 0 10 0C7.34784 0 4.8043 1.05357 2.92893 2.92893C1.05357 4.8043 0 7.34784 0 10C0 18 10 29 10 29Z"
            strokeWidth={2}
            className="fill-selected stroke-foreground"
          />
          <circle cx={10} cy={9} r={3.6} className="fill-card" />
        </g>
      )}
    </svg>
  );
}
