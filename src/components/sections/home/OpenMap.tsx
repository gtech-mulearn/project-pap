"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { KeralaMap } from "@/components/art";
import { useMapShapes, usePinch, useReducedMotion, useTapOutside } from "@/hooks";
import type { MapPlace } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { AreaArrow } from "./AreaArrow";
import { AreaCard } from "./AreaCard";
import type { OpenMapProps } from "./home.types";
import { ERNAKULAM, stepInto, wardsInSeat, type MapStep } from "@/lib/map-steps";

/** Leaflet is read only once a district is opened. */
const AreaMap = dynamic(() => import("./AreaMap").then((m) => m.AreaMap), { ssr: false });

const LIFT = { duration: 550, easing: "ease-in-out" };
const nothing = () => {};

/** Where the drawn Ernakulam is, as a transform that shrinks the opened map onto it. */
function onTheDrawing(map: Element, drawing: Element) {
  const [to, from] = [map.getBoundingClientRect(), drawing.querySelector('[data-district="ernakulam"]')!.getBoundingClientRect()];
  const [x, y] = [from.x + from.width / 2 - (to.x + to.width / 2), from.y + from.height / 2 - (to.y + to.height / 2)];
  return { transform: `translate(${x}px, ${y}px) scale(${from.height / to.height})`, opacity: 0.2 };
}

/**
 * The opened Ernakulam (#113), in the drawing's place: its seats, then a seat's local bodies, then their wards. It lifts
 * off the drawing, which stays behind it, faded, and goes back down into it.
 */
export function OpenMap({ lang, config, onStale, onClose }: OpenMapProps) {
  const [steps, setSteps] = useState<MapStep[]>([ERNAKULAM]);
  const [picked, setPicked] = useState<string | null>(null);
  // A ward has nothing inside it: the map stays on its local body, with the ward marked.
  const areas = steps.filter((step) => step.inside !== null);
  const area = areas[areas.length - 1];
  const above = areas.at(-2);
  const { data: read, isPlaceholderData, isError, refetch, isFetching } = useMapShapes(area, config.map_version);
  const seat = area.inside === "ward" && !isPlaceholderData ? above : undefined;
  const inSeat = useMemo(() => (read && seat ? wardsInSeat(read, seat.id) : null), [read, seat]);
  const shared = inSeat && seat && inSeat.seats > 1 ? { count: inSeat.seats, only: inSeat.shapes.features.length < read!.features.length ? seat.name : null } : null;
  const behind = useMapShapes(above ?? area, config.map_version);
  // When a level cannot be read, the one above it stays on the map.
  const data = inSeat?.shapes ?? read ?? (above && behind.data);
  const state = isError && !isFetching ? "failed" : data && !isPlaceholderData ? "ready" : "loading";

  // The map changed, or was switched off, since its settings were read.
  const stale = isError || (!!read && !isPlaceholderData && read.map_version !== config.map_version);
  useEffect(() => {
    if (stale) onStale();
  }, [stale, onStale]);

  const lifted = useRef<HTMLDivElement>(null);
  const drawing = useRef<SVGSVGElement>(null);
  const still = useReducedMotion();
  const closing = useRef(false);
  /** The drawing stays as it was until the real shapes lift off it, and comes back as they go down. */
  const [up, setUp] = useState(false);
  // Until the map is there, the rest of the pinch that opened it is taken here: it must not zoom the page or open a seat.
  usePinch(lifted, !up, { onPinch: () => true });

  function lift() {
    setUp(true);
    if (!still) lifted.current!.animate([onTheDrawing(lifted.current!, drawing.current!), { transform: "none", opacity: 1 }], LIFT);
  }

  async function close() {
    if (closing.current) return;
    closing.current = true;
    setUp(false);
    // "forwards": it stays down until it is removed.
    const down = { ...LIFT, fill: "forwards" as const };
    if (!still && up) await lifted.current!.animate([{ transform: "none", opacity: 1 }, onTheDrawing(lifted.current!, drawing.current!)], down).finished;
    onClose();
  }

  function goTo(next: MapStep[]) {
    setPicked(null);
    setSteps(next);
  }

  function select(place: MapPlace) {
    if (state === "ready") goTo([...areas, stepInto(place, area)]); // while loading, the map still shows the level before
  }

  useTapOutside("path.leaflet-interactive, [data-map-card]", () => goTo(areas));

  const back = (kept: number) => (kept === 0 ? void close() : goTo(steps.slice(0, kept)));

  return (
    <div className="relative flex size-full flex-col gap-3 desk:flex-row desk:items-center">
      <div
        inert
        className={cn(
          "absolute top-0 left-1/2 -translate-x-1/2 transition-opacity duration-500 desk:top-25 desk:left-2 desk:translate-x-0",
          up && (above ? "opacity-0" : "opacity-15"),
        )}
      >
        <KeralaMap ref={drawing} label="" districtLabel={() => ""} selected={up ? null : "ernakulam"} onSelect={nothing} />
      </div>
      <div ref={lifted} className="relative h-108 touch-pan-x touch-pan-y desk:h-full desk:min-w-0 desk:flex-1">
        {data && (
          <AreaMap
            lang={lang}
            shapes={data}
            behind={above && behind.data}
            area={steps[steps.length - 1].id}
            shared={!!shared?.only}
            picked={picked}
            onPick={setPicked}
            onSelect={select}
            onOut={() => back(areas.length - 1)}
            onShown={lift}
            className="size-full"
          />
        )}
      </div>
      <AreaCard
        lang={lang}
        steps={steps}
        shapes={state === "ready" ? data : undefined}
        shared={shared}
        state={state}
        notice={config.notice}
        picked={picked}
        onBack={back}
        onSelect={select}
        onRetry={() => void refetch()}
        className="relative max-h-80 desk:max-h-full desk:w-64"
      />
      {(picked || area !== steps[steps.length - 1]) && <AreaArrow />}
    </div>
  );
}
