import type { Localized } from "@/lib/i18n";
import { routes, searchHref } from "@/lib/routes";

/** Mock content for 01 Home (Figma 198:4584 / 198:4699 / 198:4814 / 198:4869). */
export const home = {
  title: {
    en: "Political Accountability Platform",
    ml: "രാഷ്ട്രീയ ഉത്തരവാദിത്ത പ്ലാറ്റ്ഫോം",
  },
  intro: {
    en: "Who represents you, what they promised, what was built and the money set aside for it.",
    ml: "നിങ്ങളെ ആര് പ്രതിനിധീകരിക്കുന്നു, അവർ എന്ത് വാഗ്ദാനം ചെയ്തു, എന്ത് നിർമ്മിച്ചു, അതിനായി എത്ര പണം നീക്കിവച്ചു.",
  },
  tryLabel: { en: "Try:", ml: "ശ്രമിക്കൂ:" },
  suggestions: [
    { label: { en: "Kalamassery", ml: "കളമശ്ശേരി" }, href: searchHref("Kalamassery") }, // go:02
    { label: { en: "Ward 12", ml: "വാർഡ് 12" }, href: routes.ward("ward-12") }, // go:07
    { label: { en: "[MLA name]", ml: "[എം.എൽ.എയുടെ പേര്]" }, href: routes.person("mla") }, // go:08
  ] satisfies { label: Localized; href: string }[],
  browseLink: { en: "Browse by place ›", ml: "സ്ഥലം വഴി കണ്ടെത്തുക ›" },
  pilotNote: {
    en: "Pilot: Ernakulam Lok Sabha constituency · Data last updated 12 Oct 2026",
    ml: "പൈലറ്റ്: എറണാകുളം ലോക്സഭാ മണ്ഡലം · ഡാറ്റ അവസാനം പുതുക്കിയത് 12 ഒക്ടോ 2026",
  },
  pilotCard: {
    href: routes.place("ernakulam"), // go:04
    badge: { en: "PILOT · LIVE NOW", ml: "പൈലറ്റ് · ഇപ്പോൾ ലഭ്യം" },
    name: { en: "Ernakulam", ml: "എറണാകുളം" },
    summary: {
      en: "Lok Sabha constituency · 7 assembly constituencies",
      ml: "ലോക്സഭാ മണ്ഡലം · 7 നിയമസഭാ മണ്ഡലങ്ങൾ",
    },
    cta: { en: "Explore Ernakulam ›", ml: "എറണാകുളം കാണുക ›" },
    photoCredit: {
      en: "Photo: Chinese fishing nets, Fort Kochi. Kerala Tourism, CC BY-SA 2.0",
      ml: "ചിത്രം: ചീനവല, ഫോർട്ട് കൊച്ചി. കേരള ടൂറിസം, CC BY-SA 2.0",
    },
    photoAlt: {
      en: "Chinese fishing nets at Fort Kochi at sunset",
      ml: "സൂര്യാസ്തമയത്തിൽ ഫോർട്ട് കൊച്ചിയിലെ ചീനവല",
    },
  },
  mapCaption: {
    en: "Tap a district. Ernakulam is live in the pilot.",
    ml: "ഒരു ജില്ല തൊടുക. പൈലറ്റിൽ എറണാകുളം ലഭ്യം.",
  },
  mapAlt: {
    en: "Map of Keralam's 14 districts with Ernakulam highlighted",
    ml: "എറണാകുളം അടയാളപ്പെടുത്തിയ കേരളത്തിലെ 14 ജില്ലകളുടെ ഭൂപടം",
  },
};

/**
 * District labels on the Kerala map. `inset` is the label box (top right bottom
 * left, % of the 330.781 × 580 map frame) copied from each Figma frame.
 */
export type DistrictLabel = { name: Localized; inset: Localized; live?: boolean };

export const districtLabels: DistrictLabel[] = [
  { name: { en: "Kasaragod", ml: "കാസർഗോഡ്" }, inset: { en: "9.94% 80.4% 88.34% 9.32%", ml: "9.94% 78.28% 88.34% 7.51%" } },
  { name: { en: "Kannur", ml: "കണ്ണൂർ" }, inset: { en: "19.12% 67.87% 79.16% 25.18%", ml: "19.12% 67.57% 79.16% 24.57%" } },
  { name: { en: "Wayanad", ml: "വയനാട്" }, inset: { en: "24.88% 46.73% 73.4% 44.5%", ml: "24.88% 47.04% 73.4% 44.5%" } },
  { name: { en: "Kozhikode", ml: "കോഴിക്കോട്" }, inset: { en: "30.07% 55.77% 68.21% 34.25%", ml: "30.07% 53.96% 68.21% 32.44%" } },
  { name: { en: "Malappuram", ml: "മലപ്പുറം" }, inset: { en: "37.57% 42.33% 60.71% 45.58%", ml: "37.57% 43.84% 60.71% 47.39%" } },
  { name: { en: "Palakkad", ml: "പാലക്കാട്" }, inset: { en: "44.24% 33.83% 54.04% 57.4%", ml: "44.24% 33.23% 54.04% 56.49%" } },
  { name: { en: "Thrissur", ml: "തൃശ്ശൂർ" }, inset: { en: "50.71% 35.29% 47.56% 56.55%", ml: "50.71% 35.59% 47.56% 56.55%" } },
  { name: { en: "Ernakulam", ml: "എറണാകുളം" }, inset: { en: "59.75% 31.77% 38.52% 57.95%", ml: "59.75% 29.66% 38.52% 56.14%" }, live: true },
  { name: { en: "Idukki", ml: "ഇടുക്കി" }, inset: { en: "64.63% 15.33% 33.65% 78.63%", ml: "64.63% 14.12% 33.65% 77.72%" } },
  { name: { en: "Kottayam", ml: "കോട്ടയം" }, inset: { en: "68.51% 25.83% 29.77% 64.8%", ml: "68.51% 26.13% 29.77% 64.8%" } },
  { name: { en: "Alappuzha", ml: "ആലപ്പുഴ" }, inset: { en: "71.47% 32.1% 26.8% 57.62%", ml: "71.47% 32.1% 26.8% 57.93%" } },
  { name: { en: "Pathanamthitta", ml: "പത്തനംതിട്ട" }, inset: { en: "75.78% 15.53% 22.5% 69.05%", ml: "75.78% 17.04% 22.5% 70.26%" } },
  { name: { en: "Kollam", ml: "കൊല്ലം" }, inset: { en: "82.37% 20.37% 15.91% 72.98%", ml: "82.37% 19.77% 15.91% 72.37%" } },
  { name: { en: "Thiruvananthapuram", ml: "തിരുവനന്തപുരം" }, inset: { en: "90.55% 9.39% 7.73% 70.05%", ml: "90.55% 10.6% 7.73% 71.56%" } },
];

/**
 * 01 Home, Figma "Kerala first (v3)" page: EN 01 Home 37:7631, ML 01 Home 37:7760, EN Phone Home 37:7559,
 * ML Phone Home 37:8779 (map hover state: 40:1548 / 40:2152). Home follows v3; every other page follows v5.
 * `home` above (v5) stays because 04's hero photo reuses its alt text and credit.
 */
export const homeV3 = {
  /** Title in three lines; the last is drawn in the label (gold) colour. */
  title: {
    en: ["Political", "Accountability", "Platform"],
    ml: ["രാഷ്ട്രീയ", "ഉത്തരവാദിത്ത", "പ്ലാറ്റ്ഫോം"],
  } satisfies Record<"en" | "ml", [string, string, string]>,
  search: {
    label: { en: "Search", ml: "തിരയൂ" },
    placeholder: { en: "Search a name or place", ml: "പേരോ സ്ഥലമോ തിരയൂ" },
    /** "Use my location" (v3 go: 02 Place → Ernakulam, like the v5 pilot card). */
    location: { en: "Use my location", ml: "എന്റെ ലൊക്കേഷൻ ഉപയോഗിക്കൂ" },
    locationHref: routes.place("ernakulam"),
  },
  links: [
    // v3 go: M1 Browse by place → v5 03 Browse by place
    { label: { en: "Browse by place ›", ml: "സ്ഥലം വഴി കാണൂ ›" }, href: routes.browse() },
    // v3 go: B1 Ernakulam at a glance → v5 03, which is the Ernakulam district page and opens with "Ernakulam at a glance"
    { label: { en: "Ernakulam at a glance ›", ml: "എറണാകുളം ഒറ്റനോട്ടത്തിൽ ›" }, href: routes.browse() },
  ] satisfies { label: Localized; href: string }[],
  card: {
    href: routes.browse(), // Ernakulam district page (v5 03)
    badge: { en: "LIVE NOW", ml: "ഇപ്പോൾ ലഭ്യം" },
    name: { en: "Ernakulam", ml: "എറണാകുളം" },
    district: { en: "Ernakulam district", ml: "എറണാകുളം ജില്ല" },
    place: { en: "Chinese fishing nets, Fort Kochi", ml: "ഫോർട്ട് കൊച്ചിയിലെ ചീനവലകൾ" },
    cta: { en: "Explore Ernakulam ›", ml: "എറണാകുളം കാണൂ ›" },
    credit: { en: "Photo: Kerala Tourism, CC BY-SA 2.0", ml: "ഫോട്ടോ: Kerala Tourism, CC BY-SA 2.0" },
    photoAlt: { en: "Chinese fishing nets, Fort Kochi, Ernakulam", ml: "ഫോർട്ട് കൊച്ചിയിലെ ചീനവലകൾ, എറണാകുളം" },
  },
  mapAlt: {
    en: "Map of Keralam. Hover or tap a district to see its place.",
    ml: "കേരളത്തിന്റെ മാപ്പ്. ഒരു ജില്ല തൊട്ടാൽ അവിടത്തെ സ്ഥലം കാണാം.",
  },
};

/** v3 map labels: label box (top right bottom left, % of the 365 × 640 map frame) from each v3 frame. */
export const districtLabelsV3: DistrictLabel[] = [
  { name: { en: "Kasaragod", ml: "കാസർഗോഡ്" }, inset: { en: "9.94% 80.54% 88.35% 9.32%", ml: "9.68% 77.19% 88.13% 5.55%" } },
  { name: { en: "Kannur", ml: "കണ്ണൂർ" }, inset: { en: "19.12% 67.7% 79.16% 25.18%", ml: "18.86% 66.21% 78.95% 24.2%" } },
  { name: { en: "Wayanad", ml: "വയനാട്" }, inset: { en: "24.88% 46.73% 73.4% 44.5%", ml: "24.62% 45.84% 73.19% 44.02%" } },
  { name: { en: "Kozhikode", ml: "കോഴിക്കോട്" }, inset: { en: "30.07% 55.89% 68.21% 34.25%", ml: "29.81% 52.56% 68% 31%" } },
  { name: { en: "Malappuram", ml: "മലപ്പുറം" }, inset: { en: "37.57% 42.37% 60.71% 45.58%", ml: "37.31% 42.69% 60.5% 46.62%" } },
  { name: { en: "Palakkad", ml: "പാലക്കാട്" }, inset: { en: "44.24% 33.83% 54.04% 57.4%", ml: "43.98% 32.02% 53.83% 55.65%" } },
  { name: { en: "Thrissur", ml: "തൃശ്ശൂർ" }, inset: { en: "50.71% 35.5% 47.57% 56.55%", ml: "50.46% 34.88% 47.36% 55.8%" } },
  { name: { en: "Ernakulam", ml: "എറണാകുളം" }, inset: { en: "59.75% 31.64% 38.53% 57.95%", ml: "59.5% 28.29% 38.32% 54.45%" }, live: true },
  { name: { en: "Idukki", ml: "ഇടുക്കി" }, inset: { en: "64.63% 15.35% 33.65% 78.63%", ml: "64.37% 13.24% 33.44% 76.9%" } },
  { name: { en: "Kottayam", ml: "കോട്ടയം" }, inset: { en: "68.51% 25.88% 29.77% 64.8%", ml: "68.25% 24.99% 29.56% 64.05%" } },
  { name: { en: "Alappuzha", ml: "ആലപ്പുഴ" }, inset: { en: "71.47% 32.24% 26.81% 57.62%", ml: "71.22% 31.62% 26.6% 56.33%" } },
  { name: { en: "Pathanamthitta", ml: "പത്തനംതിട്ട" }, inset: { en: "75.78% 15.61% 22.5% 69.05%", ml: "75.52% 15.61% 22.29% 69.05%" } },
  { name: { en: "Kollam", ml: "കൊല്ലം" }, inset: { en: "82.37% 20.45% 15.92% 72.98%", ml: "82.11% 18.93% 15.7% 71.75%" } },
  { name: { en: "Thiruvananthapuram", ml: "തിരുവനന്തപുരം" }, inset: { en: "90.55% 9.4% 7.73% 70.05%", ml: "90.29% 9.08% 7.52% 69.55%" } },
];
