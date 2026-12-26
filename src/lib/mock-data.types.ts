import type { Localized } from "@/lib/i18n";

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
  name: Localized;
  /** The name awaits a check (the "?" mark). */
  nameAwaiting?: boolean;
  /** The member in each term the records hold; a term missing here has no one recorded (shown as no name). */
  holders: Partial<Record<TermId, Localized>>;
  /** Lok Sabha seat: assembly seats inside it. */
  assemblyCount?: number;
  /** Assembly seat: local bodies inside it. */
  localBodyCount?: number;
};

/**
 * One "at a glance" figure: a number from the API, "notAdded" (the API has none loaded) or "error" (the API failed).
 * Neither of the last two is ever shown as 0.
 */
export type GlanceFigure = number | "notAdded" | "error";

/** "At a glance" figures. Counts are per term; money is in paise, for the latest financial year the API holds. */
export type DistrictGlance = {
  mp: Partial<Record<TermId, number>>;
  mla: Partial<Record<TermId, number>>;
  seats: number;
  works: GlanceFigure;
  mlaFundsPaise: GlanceFigure;
  mpFundsPaise: GlanceFigure;
  /** The MP fund statement's date, only when mpFundsPaise is an MP fund's running total for the term (`mp_fund`). */
  mpFundsAsOf?: string;
  planFundPaise: GlanceFigure;
};

export type DistrictDetail = {
  slug: string;
  lokSabha: PlaceSummary;
  assembly: PlaceSummary[];
  corporations: PlaceSummary[];
  glance: DistrictGlance;
};
