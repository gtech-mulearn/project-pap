"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { MapConfig, MapLevel, MapShapes } from "@/lib/api/types";

async function read<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(`/api/map/${path}`, { signal });
  if (!response.ok) throw new Error(`Map data failed: ${response.status}`);
  return response.json();
}

/** The public map's settings. undefined until read, or when they cannot be read: the map then stays closed. */
export function useMapConfig(): MapConfig | undefined {
  return useQuery({ queryKey: ["map-config"], queryFn: ({ signal }) => read<MapConfig>("config", signal), staleTime: 5 * 60_000 }).data;
}

/** The shapes of the level inside a place. The last ones stay (`isPlaceholderData`) while the next are read. */
export function useMapShapes({ id: within, inside }: { id: string; inside: MapLevel | null }, version: string) {
  const level = inside ?? "ward";
  return useQuery({
    queryKey: ["map-shapes", version, level, within],
    queryFn: ({ signal }) => read<MapShapes>(`shapes?${new URLSearchParams({ level, within, v: version })}`, signal),
    staleTime: Infinity, // a changed shape comes with a new version
    placeholderData: keepPreviousData,
    retry: 1,
  });
}
