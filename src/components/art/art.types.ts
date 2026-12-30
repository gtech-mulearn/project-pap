import type { Ref } from "react";
import type { DistrictSlug } from "@/data";
import type { GlanceField, GlanceValues } from "@/lib/district";
import type { Lang, MessageKey } from "@/lib/i18n";

export type MapShape = {
  /** The district outline, in map units (viewBox 0 0 242 433). */
  d: string;
  /** Where the selected-district pin points. */
  x: number;
  y: number;
};

export type KasavuBorderProps = {
  className?: string;
};

export type KeralaMapProps = {
  /** Accessible name of the whole map. */
  label: string;
  /** Accessible name of one district. */
  districtLabel: (slug: DistrictSlug) => string;
  selected: DistrictSlug | null;
  onSelect: (slug: DistrictSlug) => void;
  className?: string;
  /** The drawing; each district in it has `data-district`. */
  ref?: Ref<SVGSVGElement>;
};

export type LandmarkProps = {
  slug: DistrictSlug;
  className?: string;
};

/** A Figma motion on one layer of the district art; the class for each is in ArtLayers. */
export type ArtMotion =
  | "birds"
  | "waveLeft"
  | "waveRight"
  | "net"
  | "bobSign"
  | "bobCoins"
  | "bobPalm"
  | "sway"
  | "swing"
  | "swingSlow"
  | "sparkle"
  | "spin"
  | "drift"
  | "crown"
  | "rock";

export type ArtTextTone = "ink" | "emphasis" | "note" | "bag" | "coin";

/** Text drawn inside an illustration: a catalogue message whose placeholders come from glance figures. */
export type ArtText = {
  key: MessageKey;
  vars?: Partial<Record<string, GlanceField>>;
  /** Not drawn while this figure is the dash (not loaded or failed): its unit ("CRORE", "Cr") would read as money. */
  optional?: GlanceField;
  /** SVG matrix(a b c d e f) of the text box, in scene units. */
  matrix: readonly number[];
  width: number;
  height: number;
  size: number;
  center: boolean;
  tone: ArtTextTone;
};

/** One run of the scene, in Figma drawing order. Named parts move on their own; "front" and "back" belong to one card face. */
type ArtPart = {
  name?: string;
  face?: ArtFace;
  /** Pivot the part turns around (a shoulder, a sheet's centre), in scene units. */
  origin?: readonly number[];
  src?: string;
  /** Where a part smaller than the scene sits: [x, y, width, height] in scene units. Omitted: the image fills the scene. */
  box?: readonly number[];
  texts?: readonly ArtText[];
};

type ArtGroup = {
  name?: string;
  motion?: ArtMotion;
  /** Pivot the group turns, bobs or scales around, in scene units. */
  origin?: readonly number[];
  parts: readonly ArtPart[];
};

export type ArtFace = "front" | "back";

export type ArtScene = {
  width: number;
  height: number;
  groups: readonly ArtGroup[];
};

export type GlanceKind = "people" | "papers" | "bag" | "hand";

/** A glance illustration and where it sits inside its card. */
export type GlanceCardScene = ArtScene & {
  x: number;
  y: number;
  /** The group that turns over in 3D (04 → 04b) and its box [x, y, width, height], in scene units. */
  flip: { group: string; box: readonly number[] };
};

export type ArtLayersProps = {
  scene: ArtScene;
  lang?: Lang;
  values?: GlanceValues;
  /** Draw only this face's texts and images; parts with no face are drawn on both. */
  face?: ArtFace;
  /** Extra classes by group or part name, e.g. a click animation; they replace that layer's idle motion. */
  classes?: Partial<Record<string, string>>;
};

export type DistrictArtProps = {
  /** Play the one-off "bring in the catch" dip. */
  hauling: boolean;
  onHaulEnd: () => void;
  className?: string;
};

/** A place hero's art (05 palm, 04c halwa): plays its one-off tap motion while `playing`. */
export type PlaceArtProps = {
  playing: boolean;
  onPlayEnd: () => void;
  className?: string;
};

export type GlanceArtProps = {
  kind: GlanceKind;
  lang: Lang;
  values: GlanceValues;
  /** The sign or tag shows its back (04b). */
  flipped: boolean;
  classes?: Partial<Record<string, string>>;
  className?: string;
};

/** One glance illustration; its sign or tag turns over when the card is pressed. */
export type GlanceIllustrationProps = {
  lang: Lang;
  values: GlanceValues;
  flipped: boolean;
  /** The click animation is playing. */
  playing: boolean;
  className?: string;
};

export type CoinsIllustrationProps = GlanceIllustrationProps & {
  kind: "bag" | "hand";
};

/** Glyph names in public/art/glyphs (from needed/svg). */
export type GlyphName =
  | "kathakali"
  | "thullal1"
  | "thullal2"
  | "sadya"
  | "chenda"
  | "jackfruit"
  | "kannadi"
  | "appam"
  | "pookalam"
  | "maveli-walk"
  | "elathalam"
  | "puttu-steam"
  | "mohini1"
  | "mohini2"
  | "maveli-welcome";

export type GlyphProps = {
  name: GlyphName;
  /** Width and height in px (the placement spec gives each glyph's size per screen). */
  size: number;
  /** For a glyph that is not square (sadya is 96x58); defaults to size. */
  height?: number;
  className?: string;
};

export type PersonSkyProps = {
  className?: string;
};

export type MaveliRunnerProps = {
  /** Dust puffs behind the heels (01d, the runner on the border). */
  dust?: boolean;
  className?: string;
};
