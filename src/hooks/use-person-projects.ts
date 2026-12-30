"use client";

import { useQuery } from "@tanstack/react-query";
import { personProjectsQuery } from "@/lib/person/queries";

/**
 * A person's own works. A failed load goes to the error page (#103), unless `throwOnError: false` (a page that only
 * uses works for one row).
 */
export function usePersonProjects(slug: string, options?: { throwOnError: false }) {
  return useQuery({ ...personProjectsQuery(slug), ...options });
}
