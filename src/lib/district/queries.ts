import { queryOptions } from "@tanstack/react-query";
import { fetchDistrict } from "@/lib/mock-data";

/** One query for a district's page, shared by the server prefetch and the client hook. */
export function districtQuery(slug: string) {
  return queryOptions({
    queryKey: ["district", slug],
    queryFn: () => fetchDistrict(slug),
    staleTime: 60 * 60 * 1000,
  });
}
