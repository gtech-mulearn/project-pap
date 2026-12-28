"use client";

import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import type { PromiseStatus } from "@/lib/api/types";
import { personPromisesQuery } from "@/lib/person";

/** A person's manifesto promises in one term and status, a page at a time; only asked for once the API says they are
 * added. The last answer stays on screen while another term or status loads. */
export function usePersonPromises(slug: string, enabled: boolean, year: number | null, status: PromiseStatus | null) {
  return useInfiniteQuery({ ...personPromisesQuery(slug, year, status), enabled, placeholderData: keepPreviousData });
}
