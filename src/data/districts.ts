import type { District, DistrictSlug } from "./districts.types";

/** The 14 districts, north to south. Ernakulam is the pilot. */
export const DISTRICTS: readonly District[] = [
  { slug: "kasaragod", live: false },
  { slug: "kannur", live: false },
  { slug: "wayanad", live: false },
  { slug: "kozhikode", live: false },
  { slug: "malappuram", live: false },
  { slug: "palakkad", live: false },
  { slug: "thrissur", live: false },
  { slug: "ernakulam", live: true },
  { slug: "idukki", live: false },
  { slug: "kottayam", live: false },
  { slug: "alappuzha", live: false },
  { slug: "pathanamthitta", live: false },
  { slug: "kollam", live: false },
  { slug: "thiruvananthapuram", live: false },
];

export function isLiveDistrict(slug: DistrictSlug): boolean {
  return DISTRICTS.some((district) => district.slug === slug && district.live);
}
