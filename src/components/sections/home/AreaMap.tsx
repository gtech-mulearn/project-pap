"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { useDoubleTap, usePinch, useReducedMotion } from "@/hooks";
import type { MapPlace, MapShapes } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import type { AreaMapProps } from "./home.types";
import { mapLabel } from "@/lib/map-steps";
import { FITTED, pinchTo } from "./pinch-zoom";

type Feature = MapShapes["features"][number];

/** Leaflet's own styles are outside Tailwind's layers, so what they also set needs "!". One colour for every area: never a party's. */
const AREA =
  "fill-map-land stroke-card transition-[fill,opacity] duration-300 hover:fill-accent data-selected:fill-selected in-data-opening:not-data-selected:opacity-25 animate-in fade-in motion-reduce:animate-none";
/** The level above, still there behind the lifted area: the area itself, and its faded neighbours. */
const BEHIND = "fill-map-land stroke-card";
const FADED = "opacity-25";
/** Not cut at the edge: a gliding map shows what was outside it. */
const LINE: L.PolylineOptions = { weight: 1.5, fillOpacity: 1, noClip: true };
const BEHIND_PANE = "behind";
/** Room around a fitted area for its shadow. */
const PADDING: L.PointTuple = [18, 18];
const LIFT_SECONDS = 0.55;
const LABEL =
  "in-data-moving:opacity-0! w-24 border-0! bg-transparent! p-0! text-center text-row-meta leading-tight! font-bold whitespace-normal! text-foreground! shadow-none! before:hidden!";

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

/** Moves the view until `bounds` fill it; the labels are hidden on the way. */
function glide(map: L.Map, bounds: L.LatLngBounds, move: boolean) {
  map.stop();
  if (!move) return void map.fitBounds(bounds, { padding: PADDING, animate: false });
  const container = map.getContainer();
  container.toggleAttribute("data-moving", true);
  map.flyToBounds(bounds, { padding: PADDING, duration: LIFT_SECONDS });
  map.once("moveend", () => container.toggleAttribute("data-moving", false));
}

/** Where a label may move, in px from its place: the nearest first. */
const STEPS = [-48, -36, -24, -12, 0, 12, 24, 36, 48];
const NUDGES = STEPS.flatMap((x) => STEPS.map((y) => [x, y])).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));

/** Moves each label that would cover an earlier one, with its middle still in its own area; hides it when there is no room. */
function declutter(layer: L.GeoJSON) {
  const kept: DOMRect[] = [];
  layer.eachLayer((area) => {
    const label = area.getTooltip()!.getElement()!;
    const shape = (area as L.Polygon).getElement() as SVGPathElement;
    label.style.translate = "";
    const box = label.firstElementChild!.getBoundingClientRect();
    const toShape = shape.getScreenCTM()!.inverse();
    const free = NUDGES.map(([x, y]) => new DOMRect(box.x + x, box.y + y, box.width, box.height)).find(
      (at) =>
        !kept.some((k) => at.left < k.right && at.right > k.left && at.top < k.bottom && at.bottom > k.top) &&
        (at.x === box.x && at.y === box.y || shape.isPointInFill(new DOMPoint(at.x + at.width / 2, at.y + at.height / 2).matrixTransform(toShape))),
    );
    label.style.visibility = free ? "" : "hidden";
    if (!free) return;
    label.style.translate = `${free.x - box.x}px ${free.y - box.y}px`;
    kept.push(free);
  });
}

/**
 * The areas of one level, drawn with Leaflet on a plain background. A tap chooses an area; a pinch then looks inside it
 * (or inside the one under the fingers, when none is chosen), and so does a double tap. Pinching the other way goes back
 * up. The opened area lifts: it grows from where it is, over its faded neighbours. It is a picture for screen readers
 * and the keyboard: the card's list holds the same places as buttons.
 */
export function AreaMap({ lang, shapes, behind, area, shared, picked, onPick, onSelect, onOut, onShown, className }: AreaMapProps) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  /** The level at its fitted size: its zoom, and how to go back to it. */
  const fitted = useRef({ zoom: 0, restore: () => {} });
  /** Puts the labels of the level where they do not cover each other. */
  const placeLabels = useRef(() => {});
  const placeOf = useRef(new WeakMap<Element, Feature["properties"]>());
  const pinchStart = useRef<number | null>(null);
  const isDoubleTap = useDoubleTap();
  const tap = useRef<(place: MapPlace) => void>(() => {});
  const still = useRef(true);
  const shown = useRef(onShown);
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    still.current = reducedMotion;
    // A ward has nothing inside it: one tap shows it in the card.
    tap.current = (place) => (place.type === "ward" || isDoubleTap(place.id) ? onSelect(place) : onPick(place.id));
  });

  useEffect(() => {
    const created = L.map(box.current!, {
      zoomControl: false, attributionControl: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false,
      boxZoom: false, keyboard: false, dragging: false, zoomSnap: 0, trackResize: false,
      fadeAnimation: false, // a label fading out would still count in declutter()
    });
    created.createPane(BEHIND_PANE).style.zIndex = "300"; // under the areas (400)
    map.current = created;
    fitted.current.zoom = 0; // a new map has no view yet (React makes two in development)
    return () => {
      map.current = null;
      created.remove();
    };
  }, []);

  useEffect(() => {
    const [container, current] = [box.current!, map.current!];
    if (shapes.features.length === 0) return;
    const places = placeOf.current;
    const layer = L.geoJSON(shapes.features.map(biggestFirst).sort(bySize), {
      style: { ...LINE, className: AREA },
      onEachFeature: ({ properties }: Feature, area) => {
        const text = document.createElement("span"); // as text: a name never becomes HTML
        text.textContent = mapLabel(properties)[lang];
        area.bindTooltip(text, { permanent: true, direction: "center", className: LABEL, opacity: 1 });
        area.on("click", () => tap.current(properties));
        area.on("add", () => places.set((area as L.Polygon).getElement()!, properties));
      },
    });
    const bounds = layer.getBounds();
    const settle = () => {
      if (pinchStart.current === null) declutter(layer); // too slow for every move of a pinch
    };
    placeLabels.current = settle;
    const fit = (move: boolean) => {
      current.stop();
      current.invalidateSize({ animate: false });
      fitted.current.zoom = current.getBoundsZoom(bounds, false, L.point(PADDING).multiplyBy(2));
      current.dragging.disable();
      glide(current, bounds, move && !still.current);
    };
    fitted.current.restore = () => fit(true);
    const keepInView = () => void current.panInsideBounds(bounds, { animate: false });
    current.on("dragend", keepInView);
    // Labels are placed when their layer is added, so the first level needs a view before it; the others glide to theirs.
    const first = fitted.current.zoom === 0;
    if (first) current.fitBounds(bounds, { animate: false });
    layer.addTo(current);
    current.on("moveend", settle);
    fit(!first);
    let size = `${container.clientWidth}x${container.clientHeight}`;
    const resized = new ResizeObserver(() => {
      const now = `${container.clientWidth}x${container.clientHeight}`;
      if (now !== size) fit(false); // it also calls once when it starts, with nothing changed
      size = now;
    });
    resized.observe(container);
    return () => {
      resized.disconnect();
      current.off("dragend", keepInView).off("moveend", settle);
      layer.remove();
    };
  }, [shapes, lang]);

  useEffect(() => {
    if (!behind) return;
    const layer = L.geoJSON(behind.features, {
      pane: BEHIND_PANE,
      interactive: false,
      style: (feature) => ({ ...LINE, className: cn(BEHIND, (shared || feature?.id !== area) && FADED) }),
    }).addTo(map.current!);
    return () => void layer.remove();
  }, [behind, area, shared]);

  // The area being opened: it starts to lift while what is inside it is still being read. A ward has nothing inside it.
  const opening = shapes.features.find((feature) => feature.id === area && feature.properties.type !== "ward");
  useEffect(() => {
    const [container, current, level] = [box.current!, map.current!, fitted.current];
    if (!opening) return;
    container.toggleAttribute("data-opening", true);
    glide(current, L.geoJSON(opening).getBounds(), !still.current);
    return () => {
      container.toggleAttribute("data-opening", false);
      if (map.current) level.restore(); // not opened after all: the reader went back while it was being read
    };
  }, [opening]);

  const marked = picked ?? area;
  useEffect(() => {
    map.current!.eachLayer((layer) => {
      if (!(layer instanceof L.Polygon) || layer.options.pane === BEHIND_PANE) return;
      const chosen = layer.feature?.id === marked;
      layer.getElement()?.toggleAttribute("data-selected", chosen);
      if (chosen) layer.bringToFront();
    });
  }, [shapes, marked]);

  useEffect(() => shown.current(), []);

  const wards = shapes.features[0]?.properties.type === "ward";
  usePinch(box, true, {
    onPinch: ({ total, x, y, dx, dy }) => {
      const current = map.current!;
      if (pinchStart.current === null) {
        current.stop(); // still gliding: the fingers take over
        pinchStart.current = 2 ** (current.getZoom() - fitted.current.zoom);
      }
      const { scale, go } = pinchTo({ start: pinchStart.current, total, free: wards });
      const chosen = shapes.features.find((feature) => feature.id === picked);
      const target = go === "in" ? (chosen?.properties ?? placeOf.current.get(document.elementFromPoint(x, y)!)) : undefined;
      if (go === "out" || target) {
        pinchStart.current = null;
        if (target) onSelect(target);
        else onOut();
        return true;
      }
      const corner = box.current!.getBoundingClientRect();
      current.panBy([-dx, -dy], { animate: false });
      // The chosen area grows where it is; with none chosen, the place under the fingers stays under them.
      const around = chosen && !wards ? L.geoJSON(chosen).getBounds().getCenter() : L.point(x - corner.left, y - corner.top);
      current.setZoomAround(around, fitted.current.zoom + Math.log2(scale), { animate: false });
      return false;
    },
    onEnd: () => {
      const [current, scale] = [map.current!, 2 ** (map.current!.getZoom() - fitted.current.zoom)];
      pinchStart.current = null;
      if (!wards || scale <= FITTED) return fitted.current.restore();
      // A finger must still scroll the page, so only a mouse or trackpad drags the enlarged map.
      if (window.matchMedia("(pointer: fine)").matches) current.dragging.enable();
      placeLabels.current();
    },
  });

  return (
    <div
      ref={box}
      aria-hidden="true"
      className={cn(
        "isolate select-none touch-pan-x touch-pan-y bg-transparent! font-sans! [&_svg]:overflow-visible",
        "[&_.leaflet-overlay-pane]:drop-shadow-lift",
        // The neighbours end softly at the edge of the map's space, not in a straight cut.
        "mask-x-from-[calc(100%-14px)] mask-y-from-[calc(100%-14px)]",
        className,
      )}
    />
  );
}
