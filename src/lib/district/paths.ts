import type { PlaceKind, PlaceSummary } from "@/lib/mock-data.types";

const PREFIX: Record<PlaceKind, string> = {
  lokSabha: "/lok-sabha",
  assembly: "/seat",
  corporation: "/corporation",
};

/** The language-free path of a place's page: /lok-sabha/ernakulam, /seat/kalamassery, /corporation/kochi. */
export function placePath(place: Pick<PlaceSummary, "kind" | "slug">): string {
  return `${PREFIX[place.kind]}/${place.slug}`;
}
