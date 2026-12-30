"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { localize } from "@/lib/api/format";
import type { MapShapes } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import type { AreaMapProps } from "./home.types";

type Feature = MapShapes["features"][number];

/** Leaflet's own styles are outside Tailwind's layers, so what they also set needs "!". One colour for every area: never a party's. */
const AREA = "fill-map-land stroke-card transition-colors hover:fill-accent data-selected:fill-selected";
const LABEL =
  "w-24 border-0! bg-transparent! p-0! text-center text-row-meta leading-tight! font-bold whitespace-normal! text-foreground! shadow-none! before:hidden!";

/** The biggest of a place's parts first (Vypeen is islands): Leaflet puts the label on the first. */
function biggestFirst(feature: Feature): Feature {
  const size = (part: number[][][]) => {
    const [xs, ys] = [part[0].map((p) => p[0]), part[0].map((p) => p[1])];
    return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
  };
  const coordinates = [...feature.geometry.coordinates].sort((a, b) => size(b) - size(a));
  return { ...feature, geometry: { ...feature.geometry, coordinates } };
}

/** The bigger areas first: their labels are placed first, and kept where two would overlap. */
const bySize = ({ bbox: a }: Feature, { bbox: b }: Feature) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]);

/** Hides each label that would cover an earlier one. */
function declutter(container: HTMLElement) {
  const kept: DOMRect[] = [];
  for (const label of container.querySelectorAll<HTMLElement>(".leaflet-tooltip")) {
    const box = (label.firstElementChild ?? label).getBoundingClientRect();
    const covers = kept.some((k) => box.left < k.right && box.right > k.left && box.top < k.bottom && box.bottom > k.top);
    label.style.visibility = covers ? "hidden" : "";
    if (!covers) kept.push(box);
  }
}

/**
 * The areas of one level, drawn with Leaflet on a plain background. A tap opens an area. It is a picture for screen
 * readers and the keyboard: the card's list holds the same places as buttons.
 */
export function AreaMap({ lang, shapes, selected, onSelect, className }: AreaMapProps) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const choose = useRef(onSelect);
  useEffect(() => {
    choose.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const created = L.map(box.current!, {
      zoomControl: false, attributionControl: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false,
      boxZoom: false, keyboard: false, dragging: false, zoomSnap: 0, trackResize: false,
      fadeAnimation: false, // a label fading out would still count in declutter()
    });
    map.current = created;
    return () => {
      map.current = null;
      created.remove();
    };
  }, []);

  useEffect(() => {
    const [container, current] = [box.current!, map.current!];
    if (shapes.features.length === 0) return;
    const layer = L.geoJSON(shapes.features.map(biggestFirst).sort(bySize), {
      style: { className: AREA, weight: 1.5, fillOpacity: 1 },
      onEachFeature: ({ properties }: Feature, area) => {
        const text = document.createElement("span"); // as text: a name never becomes HTML
        text.textContent = properties.type === "ward" ? String(properties.number) : localize(properties.name)[lang];
        area.bindTooltip(text, { permanent: true, direction: "center", className: LABEL, opacity: 1 });
        area.on("click", () => choose.current(properties));
      },
    });
    const fit = () => {
      current.invalidateSize({ animate: false });
      current.fitBounds(layer.getBounds(), { padding: [8, 8], animate: false });
      declutter(container);
    };
    // Labels are placed when their layer is added, so the view must be set first.
    current.fitBounds(layer.getBounds(), { animate: false });
    layer.addTo(current);
    const resized = new ResizeObserver(fit); // also calls fit once, now
    resized.observe(container);
    return () => {
      resized.disconnect();
      layer.remove();
    };
  }, [shapes, lang]);

  useEffect(() => {
    map.current!.eachLayer((layer) => {
      if (!(layer instanceof L.Polygon)) return;
      const chosen = layer.feature?.id === selected;
      layer.getElement()?.toggleAttribute("data-selected", chosen);
      if (chosen) layer.bringToFront();
    });
  }, [shapes, selected]);

  return <div ref={box} aria-hidden="true" className={cn("isolate bg-transparent! font-sans!", className)} />;
}
