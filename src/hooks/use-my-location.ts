"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { locate } from "@/lib/locate";
import { mapShapesQuery } from "./use-map-data";

/** The browser asks the reader for permission here, unless they have already answered for this site. */
const currentPosition = () =>
  new Promise<GeolocationPosition>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 20_000, maximumAge: 60_000 }),
  );

/**
 * "Use my location": `mutate(map_version)` asks for the position and finds the places around it, down to the ward.
 * `accuracy` is in metres. Fails with a GeolocationPositionError, or another error when the shapes cannot be read.
 */
export function useMyLocation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (version: string) => {
      const { coords } = await currentPosition();
      const steps = await locate([coords.longitude, coords.latitude], (inside) => client.fetchQuery(mapShapesQuery(inside, version)));
      return { steps, accuracy: coords.accuracy };
    },
  });
}
