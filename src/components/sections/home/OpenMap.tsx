"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useMapShapes } from "@/hooks";
import type { MapPlace } from "@/lib/api/types";
import { AreaCard } from "./AreaCard";
import type { OpenMapProps } from "./home.types";
import { ERNAKULAM, stepInto, type MapStep } from "./map-steps";

/** Leaflet is read only once a district is opened. */
const AreaMap = dynamic(() => import("./AreaMap").then((m) => m.AreaMap), { ssr: false });

/** The opened Ernakulam (#113): its seats, then a seat's local bodies, then their wards, in the drawing's place. */
export function OpenMap({ lang, config, onClose }: OpenMapProps) {
  const [steps, setSteps] = useState<MapStep[]>([ERNAKULAM]);
  // A ward has nothing inside it: the map stays on its local body, with the ward marked.
  const areas = steps.filter((step) => step.inside !== null);
  const area = areas[areas.length - 1];
  const { data, isPlaceholderData, isError, refetch, isFetching } = useMapShapes(area.inside ?? "ward", area.id, config.map_version);
  const state = isError && !isFetching ? "failed" : data && !isPlaceholderData ? "ready" : "loading";

  function select(place: MapPlace) {
    if (state === "ready") setSteps([...areas, stepInto(place, area)]); // while loading, the map still shows the level before
  }

  const back = (kept: number) => (kept === 0 ? onClose() : setSteps(steps.slice(0, kept)));

  return (
    <div className="flex size-full flex-col gap-3 desk:flex-row desk:items-center">
      <div className="h-90 desk:h-full desk:min-w-0 desk:flex-1">
        {data && <AreaMap lang={lang} shapes={data} selected={steps[steps.length - 1].id} onSelect={select} onOut={() => back(areas.length - 1)} className="size-full" />}
      </div>
      <AreaCard
        lang={lang}
        steps={steps}
        shapes={state === "ready" ? data : undefined}
        state={state}
        notice={config.notice}
        onBack={back}
        onSelect={select}
        onRetry={() => void refetch()}
        className="max-h-80 desk:max-h-full desk:w-64"
      />
    </div>
  );
}
