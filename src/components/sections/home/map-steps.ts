import { localize } from "@/lib/api/format";
import { wardSlug } from "@/lib/api/slugs";
import type { MapLevel, MapPlace, MapShapes } from "@/lib/api/types";
import { LANGS, mapLocalized, t, type Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";

/** One opened place of the home page map: Ernakulam, then a seat, a local body and a ward. */
export type MapStep = {
  id: string;
  slug: string;
  name: Localized;
  /** Its page, language-free; null for a ward whose ID gives no address. */
  path: string | null;
  /** What the map shows inside it; null for a ward, the last step. */
  inside: MapLevel | null;
};

/** The pilot: the district's name and page, and the seats of Ernakulam Lok Sabha, the only ones with shapes. */
export const ERNAKULAM: MapStep = {
  id: "ocd-division/country:in/state:kl/delimitation:2008/pc:12",
  slug: "ernakulam",
  name: mapLocalized((lang) => t(lang, "district.ernakulam.name")),
  path: "/district/ernakulam",
  inside: "ac",
};

/** A place's name as listed: "Paravur", "Ward 5 · Kizhakkumpuram", or "Ward 5" without a name on record. */
export function placeName(place: MapPlace): Localized {
  const name = localize(place.name);
  if (place.type !== "ward") return name;
  return mapLocalized((lang) => [t(lang, "person.ward_rung", { ward: place.number ?? "" }), name[lang]].filter(Boolean).join(" · "));
}

const KIND = / (Grama Panchayat|Municipality|Corporation|ഗ്രാമപഞ്ചായത്ത്|നഗരസഭ|കോർപ്പറേഷൻ)$/;

/** What is written on the map, where there is little room: "Paravur", "Chendamangalam" without "Grama Panchayat", or a ward's number. */
export function mapLabel(place: MapPlace): Localized {
  const name = localize(place.name);
  return mapLocalized((lang) => (place.type === "ward" ? String(place.number) : name[lang].replace(KIND, "")));
}

/** The step a tapped place opens, inside `parent` (a ward's address needs its local body's slug). */
export function stepInto(place: MapPlace, parent: MapStep): MapStep {
  const step = { id: place.id, slug: place.slug, name: placeName(place) };
  if (place.type === "ward") {
    const slug = wardSlug(parent.slug, place.id);
    return { ...step, path: slug && routes.ward(slug), inside: null };
  }
  return { ...step, path: routes.place(place.slug), inside: place.type === "local_body" ? "ward" : "local_body" };
}

/**
 * A local body's wards, as seen from the opened seat: only those in it (Kochi Corporation lies in four seats), and in how
 * many seats the local body lies. A ward split between two seats is in both. A ward with no seat on record stays.
 */
export function wardsInSeat(shapes: MapShapes, seat: string): { shapes: MapShapes; seats: number } {
  const seatsOf = ({ properties }: MapShapes["features"][number]) => properties.assembly_seats.map(({ id }) => id);
  const features = shapes.features.filter((ward) => seatsOf(ward).length === 0 || seatsOf(ward).includes(seat));
  return { shapes: { ...shapes, features }, seats: new Set(shapes.features.flatMap(seatsOf)).size };
}

export type ListedPlace = MapPlace & { hasShape: boolean };

/** Every place of the level, with or without a shape, by seat or ward number, then by English name. */
export function listedPlaces(shapes: MapShapes): ListedPlace[] {
  const [en] = LANGS;
  return [
    ...shapes.features.map(({ properties }) => ({ ...properties, hasShape: true })),
    ...shapes.missing.map((place) => ({ ...place, hasShape: false })),
  ].sort((a, b) => (a.number ?? 0) - (b.number ?? 0) || localize(a.name)[en].localeCompare(localize(b.name)[en], en));
}
