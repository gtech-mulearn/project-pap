import type { Localized } from "@/lib/i18n";
import type { PartyRef } from "@/data/parties";
import type { TileIconName } from "@/components/ui/TileIcon";

/** 03 Search results: the rows (filled from the API by lib/api/adapters/search.ts) and the words of the counts. */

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
  /** Portrait URL (API person.photo); without one the row keeps the initials. */
  photo?: string | null;
  party: PartyRef;
};
export type PlaceRecord = Base & { kind: "place"; icon: TileIconName };
type ProjectRecord = Base & { kind: "project"; icon: TileIconName };
/** An official source document (API search only). */
type SourceSearchRecord = Base & { kind: "source"; icon: TileIconName };
/** A party or front (API search only). */
type PartySearchRecord = Base & { kind: "party"; icon: TileIconName };
/** One manifesto promise (API search only). */
type PromiseSearchRecord = Base & { kind: "promise"; icon: TileIconName };
export type SearchRecord = PersonRecord | PlaceRecord | PartySearchRecord | PromiseSearchRecord | ProjectRecord | SourceSearchRecord;
/** How many records of each kind match, which can be more than the rows listed. */
export type SearchCounts = Record<SearchRecord["kind"], number>;

export const searchCopy = {
  // [singular, plural]
  nouns: {
    person: { en: ["person", "people"], ml: ["ആൾ", "ആളുകൾ"] },
    place: { en: ["place", "places"], ml: ["സ്ഥലം", "സ്ഥലങ്ങൾ"] },
    party: { en: ["party", "parties"], ml: ["പാർട്ടി", "പാർട്ടികൾ"] },
    promise: { en: ["promise", "promises"], ml: ["വാഗ്ദാനം", "വാഗ്ദാനങ്ങൾ"] },
    project: { en: ["project", "projects"], ml: ["പദ്ധതി", "പദ്ധതികൾ"] },
    source: { en: ["source record", "source records"], ml: ["ഉറവിട രേഖ", "ഉറവിട രേഖകൾ"] },
  },
} as const;
