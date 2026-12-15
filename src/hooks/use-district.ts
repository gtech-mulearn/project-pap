"use client";

import { useQuery } from "@tanstack/react-query";
import { districtQuery } from "@/lib/district";

/** A district's records; on the district page they arrive already prefetched on the server. */
export function useDistrict(slug: string) {
  return useQuery(districtQuery(slug));
}
