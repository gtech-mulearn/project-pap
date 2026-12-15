import { t, type Lang } from "@/lib/i18n";
import type { PlaceSummary } from "@/lib/mock-data.types";

const ROLE = { lokSabha: "place.meta.mp", assembly: "place.meta.mla", corporation: "place.meta.mayor" } as const;

/** Adapter: a place's second line, "MP: … · 7 assembly constituencies". Empty slots are left out, never filled in. */
export function placeMeta(place: PlaceSummary, lang: Lang): string {
  const parts: string[] = [];
  if (place.holderName) parts.push(t(lang, ROLE[place.kind], { name: place.holderName }));
  if (place.assemblyCount) parts.push(t(lang, "place.meta.assemblyCount", { count: place.assemblyCount }));
  if (place.localBodyCount) parts.push(t(lang, "place.meta.localBodies", { count: place.localBodyCount }));
  if (parts.length === 0 && place.kind === "assembly") parts.push(t(lang, "place.meta.assembly"));
  return parts.join(" · ");
}
