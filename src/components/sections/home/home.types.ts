import type { DistrictSlug } from "@/data";
import type { MapConfig, MapPlace, MapShapes } from "@/lib/api/types";
import type { Lang } from "@/lib/i18n";
import type { MapStep } from "./map-steps";

export type HomeHeroProps = {
  lang: Lang;
};

export type HomeMapProps = {
  lang: Lang;
  className?: string;
};

export type PromptCardProps = {
  title: string;
  body: string;
  className?: string;
};

export type DistrictCardProps = {
  lang: Lang;
  slug: DistrictSlug;
  live: boolean;
  className?: string;
};

/** The map's settings while it is switched on. */
type OpenConfig = Extract<MapConfig, { enabled: true }>;

export type OpenMapProps = {
  lang: Lang;
  config: OpenConfig;
  /** Back to the drawing of Keralam. */
  onClose: () => void;
};

export type AreaMapProps = {
  lang: Lang;
  shapes: MapShapes;
  /** The ID of the marked place (a chosen ward). */
  selected: string;
  onSelect: (place: MapPlace) => void;
  /** Pinched out of this level: open the one above. */
  onOut: () => void;
  className?: string;
};

export type AreaCardProps = {
  lang: Lang;
  /** The opened places, from Ernakulam down; the last is the one shown. */
  steps: MapStep[];
  shapes: MapShapes | undefined;
  state: "loading" | "ready" | "failed";
  notice: OpenConfig["notice"];
  /** Goes back to the first `kept` steps; 0 is Keralam. */
  onBack: (kept: number) => void;
  onSelect: (place: MapPlace) => void;
  onRetry: () => void;
  className?: string;
};
