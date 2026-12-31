import type { DistrictSlug } from "@/data";
import type { MapConfig, MapPlace, MapShapes } from "@/lib/api/types";
import type { Lang, Localized } from "@/lib/i18n";
import type { MapStep } from "@/lib/map-steps";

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
  /** Opens the district on the map; only where it can be. */
  onLookInside?: () => void;
  className?: string;
};

/** The map's settings while it is switched on. */
type OpenConfig = Extract<MapConfig, { enabled: true }>;

export type OpenMapProps = {
  lang: Lang;
  config: OpenConfig;
  /** The shapes do not fit these settings: read them again. */
  onStale: () => void;
  /** Back to the drawing of Keralam. */
  onClose: () => void;
};

export type AreaMapProps = {
  lang: Lang;
  shapes: MapShapes;
  /** The shapes of the level above, once inside it. */
  behind: MapShapes | undefined;
  /** The ID of the opened place, or of the ward shown in the card. */
  area: string;
  /** Only a part of the opened place is drawn: the rest of it is faded, as its neighbours are. */
  shared: boolean;
  /** The ID of the place chosen with a tap, to be opened next. */
  picked: string | null;
  onPick: (id: string) => void;
  onSelect: (place: MapPlace) => void;
  /** Pinched out of this level: open the one above. */
  onOut: () => void;
  /** The first level is drawn. */
  onShown: () => void;
  className?: string;
};

export type AreaCardProps = {
  lang: Lang;
  /** The opened places, from Ernakulam down; the last is the one shown. */
  steps: MapStep[];
  shapes: MapShapes | undefined;
  /** Of a local body in several seats: how many, and the opened one when only its wards are shown. */
  shared: { count: number; only: Localized | null } | null;
  state: "loading" | "ready" | "failed";
  notice: OpenConfig["notice"];
  /** The ID of the place chosen on the map. */
  picked: string | null;
  /** Goes back to the first `kept` steps; 0 is Keralam. */
  onBack: (kept: number) => void;
  onSelect: (place: MapPlace) => void;
  onRetry: () => void;
  className?: string;
};
