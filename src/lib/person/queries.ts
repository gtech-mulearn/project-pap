import { QueryClient, infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import type { PromiseStatus } from "@/lib/api/types";
import type { PersonPromisePage } from "./promises";
import { fetchPersonFunds, fetchPersonOverview, fetchPersonProjects, fetchPersonPromisePage, fetchPersonSources } from "./actions";

/** One query for a person's overview, shared by the server prefetch and the client hook. */
export function personOverviewQuery(slug: string) {
  return queryOptions({
    queryKey: ["person", slug],
    queryFn: () => fetchPersonOverview(slug),
    staleTime: 60 * 1000,
  });
}

/** A person's manifesto promises in one term and status (Manifesto tab), a page at a time; shared by the server
 * prefetch and the client hook. `year` null = the newest term. */
export function personPromisesQuery(slug: string, year: number | null = null, status: PromiseStatus | null = null) {
  return infiniteQueryOptions({
    queryKey: ["person", slug, "promises", year, status],
    queryFn: ({ pageParam }) => fetchPersonPromisePage(slug, year, status, pageParam.offset, pageParam.term),
    initialPageParam: { offset: 0, term: undefined as PersonPromisePage["term"] | undefined },
    // "Show more" sends the term back, so the next page is one API call.
    getNextPageParam: (last) => (last.nextOffset === null ? null : { offset: last.nextOffset, term: last.term }),
    staleTime: 60 * 1000,
  });
}

/** The works in a person's seat (Projects tab), shared by the server prefetch and the client hook. */
export function personProjectsQuery(slug: string) {
  return queryOptions({
    queryKey: ["person", slug, "projects"],
    queryFn: () => fetchPersonProjects(slug),
    staleTime: 60 * 1000,
  });
}

/** The fund positions of a person's seat (Funds tab); null while funds are not added. */
export function personFundsQuery(slug: string) {
  return queryOptions({
    queryKey: ["person", slug, "funds"],
    queryFn: () => fetchPersonFunds(slug),
    staleTime: 60 * 1000,
  });
}

/** The official records behind a person's facts (Sources tab). */
export function personSourcesQuery(slug: string) {
  return queryOptions({
    queryKey: ["person", slug, "sources"],
    queryFn: () => fetchPersonSources(slug),
    staleTime: 60 * 1000,
  });
}

/** Server side: fetch a person into a fresh client, for the page to dehydrate (and to 404 when null). */
export async function prefetchPersonOverview(slug: string) {
  const queryClient = new QueryClient();
  // The route param arrives encoded: an API ID key (a shared slug's link) is pap-person%3A…, the API's is pap-person:….
  const person = await queryClient.fetchQuery(personOverviewQuery(decodeURIComponent(slug)));
  return { queryClient, person };
}
