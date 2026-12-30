"use client";

import { useQuery } from "@tanstack/react-query";
import { personSourcesQuery } from "@/lib/person/queries";

/** The official records behind a person's facts; only asked for when the person has any. */
export function usePersonSources(slug: string, enabled: boolean) {
  return useQuery({ ...personSourcesQuery(slug), enabled });
}
