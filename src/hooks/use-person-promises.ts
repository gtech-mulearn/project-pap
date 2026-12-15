"use client";

import { useQuery } from "@tanstack/react-query";
import { personPromisesQuery } from "@/lib/person";

/** A person's manifesto promises; only asked for once the API says they are added. */
export function usePersonPromises(slug: string, enabled: boolean) {
  return useQuery({ ...personPromisesQuery(slug), enabled });
}
