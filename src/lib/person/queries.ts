import { QueryClient, queryOptions } from "@tanstack/react-query";
import { fetchPersonFunds, fetchPersonOverview, fetchPersonProjects, fetchPersonPromises, fetchPersonSources } from "./actions";

/** One query for a person's overview, shared by the server prefetch and the client hook. */
export function personOverviewQuery(slug: string) {
  return queryOptions({
    queryKey: ["person", slug],
    queryFn: () => fetchPersonOverview(slug),
    staleTime: 60 * 1000,
  });
}

/** A person's manifesto promises (Manifesto tab), shared by the server prefetch and the client hook. */
export function personPromisesQuery(slug: string) {
  return queryOptions({
    queryKey: ["person", slug, "promises"],
    queryFn: () => fetchPersonPromises(slug),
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
