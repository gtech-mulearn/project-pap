import type { DistrictSlug } from "@/data";
import { t, type Lang } from "@/lib/i18n";
import type { PlaceSummary, TermId } from "@/lib/mock-data.types";

const ROLE = { lokSabha: "place.meta.mp", assembly: "place.meta.mla", corporation: "place.meta.mayor" } as const;

/**
 * The district page's tab title and description. The pilot "district" is the Lok Sabha constituency of that name
 * (loadDistrict reads it), so a live page says so and never "district"; a district not live yet is just its name.
 */
export function districtPageMeta(lang: Lang, slug: DistrictSlug, live: boolean): { title: string; description: string } {
  const name = t(lang, `district.${slug}.name`);
  const landmark = t(lang, `district.${slug}.landmark`);
  const site = t(lang, "site.name");
  if (!live) return { title: `${name} · ${site}`, description: landmark };
  const area = t(lang, "district.pilotTitle", { name });
  return { title: `${area} · ${site}`, description: `${area} · ${landmark}` };
}

/**
 * Adapter: a place's second line in a term, "MP: … · 7 assembly constituencies". Empty slots (no member recorded for
 * that term) are left out, never filled in.
 */
export function placeMeta(place: PlaceSummary, lang: Lang, term: TermId): string {
  const parts: string[] = [];
  const holder = place.holders[term];
  if (holder) parts.push(t(lang, ROLE[place.kind], { name: holder[lang] }));
  if (place.assemblyCount) parts.push(t(lang, "place.meta.assemblyCount", { count: place.assemblyCount }));
  if (place.localBodyCount) parts.push(t(lang, "place.meta.localBodies", { count: place.localBodyCount }));
  if (parts.length === 0 && place.kind === "assembly") parts.push(t(lang, "place.meta.assembly"));
  return parts.join(" · ");
}
