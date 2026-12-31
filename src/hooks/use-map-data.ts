"use client";

import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import type { MapConfig, MapLevel, MapShapes } from "@/lib/api/types";

async function read<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(`/api/map/${path}`, { signal });
  if (!response.ok) throw new Error(`Map data failed: ${response.status}`);
  return response.json();
}

const FEW_MINUTES = 5 * 60_000;

/**
 * The public map's settings, read again every few minutes while the map is `open` (API reference §39): it may change or
 * be switched off. `config` is undefined until read, or when it cannot be read: the map then stays closed.
 */
export function useMapConfig(open: boolean): { config: MapConfig | undefined; reread: () => void } {
  const { data, refetch } = useQuery({
    queryKey: ["map-config"],
    queryFn: ({ signal }) => read<MapConfig>("config", signal),
    staleTime: FEW_MINUTES,
    refetchInterval: open && FEW_MINUTES,
  });
  return { config: data, reread: refetch };
}

/** The shapes of the level inside a place, as the map and "use my location" both keep them. */
export function mapShapesQuery({ id: within, inside }: { id: string; inside: MapLevel | null }, version: string) {
  const level = inside ?? "ward";
  return queryOptions({
    queryKey: ["map-shapes", version, level, within],
    queryFn: ({ signal }) => read<MapShapes>(`shapes?${new URLSearchParams({ level, within, v: version })}`, signal),
    staleTime: Infinity, // a changed shape comes with a new version
    retry: 1,
  });
}

/** The shapes of the level inside a place. The last ones stay (`isPlaceholderData`) while the next are read. */
export function useMapShapes(area: { id: string; inside: MapLevel | null }, version: string) {
  return useQuery({ ...mapShapesQuery(area, version), placeholderData: keepPreviousData });
}
