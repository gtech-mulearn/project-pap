import type { MessageKey } from "@/lib/i18n";

/** The three kinds of elected body a term can belong to (Figma 04a menu groups). */
export type TermGroup = "assembly" | "lokSabha" | "council";

export type TermId = "a16" | "a15" | "ls18" | "ls17" | "c2025" | "c2020";

export type Term = {
  id: TermId;
  group: TermGroup;
  /** The term that is running now. */
  current: boolean;
};

/** The term chosen for each group; applies to every page opened from the district. */
export type SelectedTerms = Record<TermGroup, TermId>;

export type PlaceKind = "lokSabha" | "assembly" | "corporation";

export type PlaceSummary = {
  slug: string;
  kind: PlaceKind;
  /** Message-catalogue key of the place name. */
  nameKey: MessageKey;
  /** The elected member's name; null while it is not in the records. */
  holderName: string | null;
  /** Lok Sabha seat: assembly seats inside it. */
  assemblyCount?: number;
  /** Assembly seat: local bodies inside it. */
  localBodyCount?: number;
};

/** "At a glance" figures. Money is in crore rupees. */
export type DistrictGlance = {
  mp: number;
  mla: number;
  works: number;
  seats: number;
  mlaFundsCr: number;
  mpFundsCr: number;
  planFundCr: number;
};

export type DistrictDetail = {
  slug: string;
  live: boolean;
  lokSabha: PlaceSummary;
  assembly: PlaceSummary[];
  corporations: PlaceSummary[];
  glance: DistrictGlance;
};
