import type { ReactNode } from "react";
import type { GlanceKind } from "@/components/art";
import type { DistrictSlug } from "@/data";
import type { GlanceValues } from "@/lib/district";
import type { Lang } from "@/lib/i18n";
import type { PlaceSummary, TermGroup as TermGroupName, TermId } from "@/lib/mock-data.types";

export type DistrictSectionProps = {
  lang: Lang;
  slug: DistrictSlug;
  className?: string;
};

export type DistrictHeroProps = {
  lang: Lang;
  className?: string;
};

export type TermPickerProps = {
  lang: Lang;
  /** The district's name, in the page language. */
  districtName: string;
  className?: string;
};

export type TermGroupProps = {
  lang: Lang;
  group: TermGroupName;
  value: TermId;
  onValueChange: (id: TermId) => void;
};

export type PlacePanelProps = {
  title: string;
  children: ReactNode;
  className?: string;
};

export type PlaceRowProps = {
  lang: Lang;
  place: PlaceSummary;
  className?: string;
};

export type PlaceRowsProps = {
  lang: Lang;
  places: readonly PlaceSummary[];
  /** Phone: one row of cards that scrolls sideways; desktop: a two-column grid. */
  scroll?: boolean;
};

export type GlancePanelProps = {
  lang: Lang;
  values: GlanceValues;
  className?: string;
};

export type GlanceCardProps = {
  lang: Lang;
  kind: GlanceKind;
  values: GlanceValues;
};

export type GlanceEffects = {
  /** The whole card bounces. */
  cardBounce: boolean;
  /** Coins spill out (CoinBurst). */
  coins: boolean;
};

export type GlanceTap = {
  flipped: boolean;
  effects: GlanceEffects;
};
