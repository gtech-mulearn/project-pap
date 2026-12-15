"use client";

import { useQuery } from "@tanstack/react-query";
import { personProjectsQuery } from "@/lib/person";

/** The works in a person's seat; only asked for once the API says works are added. */
export function usePersonProjects(slug: string, enabled: boolean) {
  return useQuery({ ...personProjectsQuery(slug), enabled });
}
