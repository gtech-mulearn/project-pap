"use client";

import { useQuery } from "@tanstack/react-query";
import { personOverviewQuery } from "@/lib/person/queries";

/** A person's overview; on the person page it arrives already prefetched on the server. */
export function usePersonOverview(slug: string) {
  return useQuery(personOverviewQuery(slug));
}
