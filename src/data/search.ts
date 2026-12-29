import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import type { PartyRef } from "@/data/parties";
import type { TileIconName } from "@/components/ui/TileIcon";

/** Mock search index for the Ernakulam pilot (content from Figma 02 Search results). */

type Base = {
  id: string;
  href: string;
  label: Localized; // Label/Caps line
  title: Localized;
  caption: Localized;
  /** Extra spellings matched by the search (Figma: "matches English, Malayalam and common spellings"). */
  keywords: string[];
};

export type PersonRecord = Base & {
  kind: "person";
  initials: string;
  /** Portrait URL (API person.photo); the mock index has none, so its rows keep the initials. */
  photo?: string | null;
  party: PartyRef;
};
export type PlaceRecord = Base & { kind: "place"; icon: TileIconName };
export type ProjectRecord = Base & { kind: "project"; icon: TileIconName };
/** An official source document (API search only). */
export type SourceSearchRecord = Base & { kind: "source"; icon: TileIconName };
/** A party or front (API search only). */
export type PartySearchRecord = Base & { kind: "party"; icon: TileIconName };
/** One manifesto promise (API search only). */
export type PromiseSearchRecord = Base & { kind: "promise"; icon: TileIconName };
export type SearchRecord = PersonRecord | PlaceRecord | PartySearchRecord | PromiseSearchRecord | ProjectRecord | SourceSearchRecord;
/** How many records of each kind match, which can be more than the rows listed. */
export type SearchCounts = Record<SearchRecord["kind"], number>;

const kalamassery = ["kalamassery", "kalamasseri", "kalamasery", "കളമശ്ശേരി", "കളമശേരി"];

export const searchIndex: SearchRecord[] = [
  {
    kind: "person",
    id: "mla-kalamassery",
    href: routes.person("mla"), // go:08
    initials: "ML",
    party: { short: { en: "IUML" } },
    label: { en: "Assembly", ml: "നിയമസഭ" },
    title: { en: "[MLA name]", ml: "[എം.എൽ.എയുടെ പേര്]" },
    caption: { en: "MLA, Kalamassery", ml: "എം.എൽ.എ, കളമശ്ശേരി" },
    keywords: [...kalamassery, "mla", "എം.എൽ.എ"],
  },
  {
    kind: "person",
    id: "chairperson-kalamassery",
    href: routes.person("chairperson"), // go:11
    initials: "CH",
    party: { short: { en: "BJP" } },
    label: { en: "Municipality", ml: "നഗരസഭ" },
    title: { en: "[Chairperson name]", ml: "[ചെയർപേഴ്സന്റെ പേര്]" },
    caption: { en: "Chairperson, Kalamassery Municipality", ml: "ചെയർപേഴ്സൺ, കളമശ്ശേരി നഗരസഭ" },
    keywords: [...kalamassery, "chairperson", "municipality", "ചെയർപേഴ്സൺ", "നഗരസഭ"],
  },
  {
    kind: "place",
    id: "ac-kalamassery",
    href: routes.place("kalamassery"), // go:04
    icon: "pin",
    label: { en: "Assembly constituency", ml: "നിയമസഭാ മണ്ഡലം" },
    title: { en: "Kalamassery", ml: "കളമശ്ശേരി" },
    caption: { en: "Ernakulam district", ml: "എറണാകുളം ജില്ല" },
    keywords: [...kalamassery, "ernakulam", "എറണാകുളം", "assembly", "constituency"],
  },
  {
    kind: "place",
    id: "municipality-kalamassery",
    href: routes.place("kalamassery-municipality"), // go:05
    icon: "building",
    label: { en: "Municipality", ml: "നഗരസഭ" },
    title: { en: "Kalamassery Municipality", ml: "കളമശ്ശേരി നഗരസഭ" },
    caption: { en: "In Kalamassery assembly constituency", ml: "കളമശ്ശേരി നിയമസഭാ മണ്ഡലത്തിൽ" },
    keywords: [...kalamassery, "municipality", "നഗരസഭ"],
  },
  {
    kind: "place",
    id: "ward-12-kalamassery",
    href: routes.ward("ward-12"), // go:07
    icon: "pin",
    label: { en: "Ward", ml: "വാർഡ്" },
    title: { en: "Ward 12, Kalamassery Municipality", ml: "വാർഡ് 12, കളമശ്ശേരി നഗരസഭ" },
    caption: { en: "Councillor: [Councillor name]", ml: "കൗൺസിലർ: [കൗൺസിലറുടെ പേര്]" },
    keywords: [...kalamassery, "ward 12", "ward", "വാർഡ് 12", "councillor", "കൗൺസിലർ"],
  },
  {
    kind: "project",
    id: "drinking-water-pipeline-1",
    href: routes.project("drinking-water-pipeline-phase-1"), // go:17
    icon: "pin",
    label: { en: "Project", ml: "പദ്ധതി" },
    title: { en: "Drinking water pipeline, phase 1", ml: "കുടിവെള്ള പൈപ്പ്‌ലൈൻ, ഒന്നാം ഘട്ടം" },
    caption: { en: "MLA fund · Kalamassery", ml: "എം.എൽ.എ ഫണ്ട് · കളമശ്ശേരി" },
    keywords: [...kalamassery, "water", "pipeline", "കുടിവെള്ളം", "mla fund"],
  },
];

/**
 * Known place terms. When a query is one of these spellings the page title shows
 * the name in the reader's language, as the ML frame does ("Kalamassery" → “കളമശ്ശേരി”).
 */
export const knownTerms: { spellings: string[]; name: Localized }[] = [
  { spellings: kalamassery, name: { en: "Kalamassery", ml: "കളമശ്ശേരി" } },
  { spellings: ["ernakulam", "എറണാകുളം"], name: { en: "Ernakulam", ml: "എറണാകുളം" } },
  { spellings: ["ward 12", "വാർഡ് 12"], name: { en: "Ward 12", ml: "വാർഡ് 12" } },
];

/** Page copy for 02 Search results. */
export const searchCopy = {
  crumb: { en: "Search", ml: "തിരയൽ" },
  title: {
    en: (q: string) => `Results for “${q}”`,
    ml: (q: string) => `“${q}” എന്നതിനുള്ള ഫലങ്ങൾ`,
  },
  blocks: {
    person: { en: "People", ml: "ആളുകൾ" },
    place: { en: "Places", ml: "സ്ഥലങ്ങൾ" },
    project: { en: "Projects", ml: "പദ്ധതികൾ" },
    source: { en: "Source records", ml: "ഉറവിട രേഖകൾ" },
  },
  // [singular, plural]
  nouns: {
    result: { en: ["result", "results"], ml: ["ഫലം", "ഫലങ്ങൾ"] },
    person: { en: ["person", "people"], ml: ["ആൾ", "ആളുകൾ"] },
    place: { en: ["place", "places"], ml: ["സ്ഥലം", "സ്ഥലങ്ങൾ"] },
    party: { en: ["party", "parties"], ml: ["പാർട്ടി", "പാർട്ടികൾ"] },
    promise: { en: ["promise", "promises"], ml: ["വാഗ്ദാനം", "വാഗ്ദാനങ്ങൾ"] },
    project: { en: ["project", "projects"], ml: ["പദ്ധതി", "പദ്ധതികൾ"] },
    source: { en: ["source record", "source records"], ml: ["ഉറവിട രേഖ", "ഉറവിട രേഖകൾ"] },
  },
} as const;
