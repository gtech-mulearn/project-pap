"use client";

import { useQuery } from "@tanstack/react-query";
import { personProjectsQuery } from "@/lib/person";

/**
 * The works in a person's seat; only asked for once the API says works are added. A failed load goes to the error page
 * (#103), unless `throwOnError: false` (a page that only uses works for one row).
 */
export function usePersonProjects(slug: string, enabled: boolean, options?: { throwOnError: false }) {
  return useQuery({ ...personProjectsQuery(slug), enabled, ...options });
}
