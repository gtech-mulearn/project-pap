import type { ReactNode } from "react";
import type { TileIconName } from "@/components/ui/TileIcon";
import type { PartyRef } from "@/data/parties";
import type { AssemblyConstituency, LocalBodyPlace, LokSabhaPlace, Ward } from "@/data/places";
import type { Lang, Localized } from "@/lib/i18n";

/** One "In charge here" rung or person, as the API adapters give it. */
export type ChainRung = AssemblyConstituency["chain"][number];
export type PersonData = AssemblyConstituency["people"][number];
export type LinkRowData = { id: string; icon: TileIconName; title: Localized; caption: Localized; href: string };

export type GlyphName =
  | "kathakali"
  | "pookalam"
  | "jackfruit"
  | "maveli-walk"
  | "elathalam"
  | "sadya"
  | "puttu-steam"
  | "chenda"
  | "kannadi";

/** `height` for glyphs that are not square (sadya is 220 × 132); defaults to `size`. */
export type GlyphProps = { name: GlyphName; size: number; height?: number; className?: string };

export type Crumb = { label: string; href?: string };

export type PlaceCrumbsProps = { lang: Lang; trail: Crumb[]; className?: string };

export type PlaceTitleProps = {
  lang: Lang;
  eyebrow: string;
  title: string;
  summary?: string;
  /** Drawn next to the title (10: the elathalam). */
  glyph?: GlyphName;
  children?: ReactNode;
};

export type InChargeProps = { lang: Lang; rungs: ChainRung[]; className?: string };

export type TermPillProps = { lang: Lang; term: string; className?: string };

export type AvatarProps = { text: string; photo?: string | null; className?: string };

export type PartyTagProps = { party: PartyRef; className?: string };

export type PersonRowProps = { lang: Lang; person: PersonData; className?: string };

export type LevelRowsProps = { lang: Lang; people: PersonData[]; className?: string };

export type LinkRowsProps = { lang: Lang; rows: LinkRowData[]; className?: string };

export type LinkRowProps = { lang: Lang; row: Omit<LinkRowData, "id">; className?: string };

export type PlaceSectionProps = {
  title: string;
  id?: string;
  more?: { label: string; href: string };
  /** A glyph perched on the section's top right corner. */
  glyph?: { name: GlyphName; size: number };
  /** "panel": a white panel (05 local bodies, the aside); "plain": a heading on the page (06-09). */
  tone?: "panel" | "plain";
  children: ReactNode;
  className?: string;
};

export type WardTile = { number: number; label: string; caption: string; href: string };

export type WardGridProps = {
  tiles: WardTile[];
  /** The ward member's avatar text ("WC" councillor, "WM" member). */
  avatar: string;
  searchLabel: string;
  placeholder: string;
  /** Text when no ward matches, with "{query}" in it. */
  noMatch: string;
};

export type FundsRow = LocalBodyPlace["funds"]["rows"][number];

export type FundsCardsProps = { lang: Lang; rows: FundsRow[]; className?: string };

export type RipeningCardProps = {
  lang: Lang;
  title?: string;
  body: string;
  link: { label: string; href: string };
  className?: string;
};

export type PlaceFootnoteProps = { lang: Lang; className?: string };

export type SceneHeroProps = { art: "palm" | "halwa"; label: string; className?: string };

export type MiniHeroProps = { lang: Lang; className?: string };

export type AssemblyPageProps = { lang: Lang; place: AssemblyConstituency };
export type LokSabhaPageProps = { lang: Lang; place: LokSabhaPlace };
export type LocalBodyPageProps = { lang: Lang; kind: "municipality" | "corporation" | "panchayat"; place: LocalBodyPlace };
export type WardPageProps = { lang: Lang; ward: Ward };
