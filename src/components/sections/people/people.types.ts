import type { ReactNode } from "react";
import type { PersonTabId } from "@/components/navigation";
import type { Lang, Localized } from "@/lib/i18n";
import type { GlyphName } from "@/components/art";
import type { LiveDeclaration } from "@/lib/api";
import type { PromiseStatus } from "@/lib/api/types";
import type { CurrentOffice, PersonElection, PersonFund, PersonOverview, PersonProject, PersonPromisePage, PersonSource, PromiseFilters } from "@/lib/person";

export type PersonViewProps = {
  lang: Lang;
  slug: string;
};

/** The pages with the Profile section: the affidavit it shows, null while none is loaded. */
export type PersonProfileViewProps = PersonViewProps & { declaration: LiveDeclaration | null };

/** The pages that also list the person's elections: the Position tab and a local body office's page. */
export type PersonElectionsViewProps = PersonViewProps & { elections: PersonElection[] };

export type PersonShellProps = {
  lang: Lang;
  person: PersonOverview;
  active: PersonTabId;
  children: ReactNode;
};

export type ProfileSectionProps = {
  lang: Lang;
  person: PersonOverview;
  declaration: LiveDeclaration | null;
};

export type PositionSectionProps = {
  lang: Lang;
  person: PersonOverview;
  elections: PersonElection[];
};

export type ElectionsSectionProps = {
  lang: Lang;
  elections: PersonElection[];
  /** The phone layout at every width, for the narrow side column of a local body office's page. */
  narrow?: boolean;
  className?: string;
};

export type ElectionRowProps = {
  lang: Lang;
  label: string;
  /** null: the label alone (a win whose margin is not on record). */
  count: number | null;
  awaiting?: boolean;
  /** The votes polled, 100% of the bar; null draws no bar. */
  total: number | null;
  /** The bar's fill. */
  bar: string;
  narrow: boolean;
  className?: string;
};

export type ManifestoSectionProps = {
  lang: Lang;
  person: PersonOverview;
  /** The term shown, with every promise loaded so far; null while none are loaded. */
  promises: PersonPromisePage | null;
  filters: PromiseFilters;
  /** Changes some filters and keeps the rest; null clears one. */
  onFilters: (next: Partial<PromiseFilters>) => void;
  /** Loads the next page; absent on the last. */
  onMore?: () => void;
  /** The promises shown are still the last choice's. */
  loading?: boolean;
  loadingMore?: boolean;
};

export type PromiseStatusBarProps = {
  lang: Lang;
  counts: Partial<Record<PromiseStatus, number>>;
  filter: PromiseStatus | null;
  onFilter: (status: PromiseStatus | null) => void;
  /** Whose promises: an MP's bar carries the appam glyph (14b), an MLA's the sadya (13b). */
  level: PersonOverview["level"];
};

export type ProjectsSectionProps = {
  lang: Lang;
  person: PersonOverview;
  projects: PersonProject[];
};

export type FundsSectionProps = {
  lang: Lang;
  person: PersonOverview;
  /** null while the API says funds are not added yet. */
  funds: PersonFund[] | null;
  /** Why an amount is missing (coverage register); none: "Not added yet". */
  missing?: Localized | null;
  /** The seat's works, to count the ones paid from these funds. */
  projects: PersonProject[];
};

export type FundMeterProps = {
  lang: Lang;
  fund: PersonFund;
  missing: Localized | null;
  /** Puts the jackfruit on the end of the fill (Figma: one per page, on the first filled meter). */
  glyph?: boolean;
};

export type SourcesSectionProps = {
  lang: Lang;
  person: PersonOverview;
  sources: PersonSource[];
};

export type NiyamasabhaSectionProps = {
  lang: Lang;
};

export type OfficeCardProps = {
  lang: Lang;
  /** The card heading's id, for aria-labelledby. */
  id: string;
  title: string;
  /** How the office is filled ("Corporation council · elected by the councillors, 2025"); null leaves it out. */
  body?: string | null;
  duties?: string[];
  /** The office's own dates and official records; left out when it is the person's only one. */
  office?: CurrentOffice;
  /** false for the page's own office: the header above already shows its dates. */
  showDates?: boolean;
  glyph?: GlyphName;
  className?: string;
};
