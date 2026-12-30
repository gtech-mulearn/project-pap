"use client";

import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import type { PromiseFilters } from "@/lib/person";
import { personPromisesQuery } from "@/lib/person/queries";

/** A person's manifesto promises in one term, topic, place and status, a page at a time; only asked for once the API
 * says they are added. While another choice loads, the last answer stays on screen; a page opened with filters in its
 * address starts from the unfiltered list the server sent. */
export function usePersonPromises(slug: string, enabled: boolean, filters: PromiseFilters) {
  const client = useQueryClient();
  return useInfiniteQuery({
    ...personPromisesQuery(slug, filters),
    enabled,
    placeholderData: (previous) => previous ?? client.getQueryData(personPromisesQuery(slug).queryKey),
  });
}
