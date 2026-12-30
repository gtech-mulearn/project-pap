import type { ReactNode } from "react";
import type { TileIconName } from "@/components/ui/TileIcon";
import type { PartyRef } from "@/data/parties";
import type { AssemblyConstituency, LocalBodyPlace, LokSabhaPlace, Ward } from "@/data/places";
import type { Election } from "@/lib/elections";
import type { Lang, Localized } from "@/lib/i18n";

/** One "In charge here" rung or person, as the API adapters give it. */
export type ChainRung = AssemblyConstituency["chain"][number];
export type PersonData = AssemblyConstituency["people"][number];
/** `awaiting`: a value in the row awaits a check: the "?" mark follows the title. */
export type LinkRowData = { id: string; icon: TileIconName; title: Localized; caption: Localized; href: string; awaiting?: boolean };

export type GlyphName =
  | "kathakali"
  | "pookalam"
  | "jackfruit"
  | "maveli-walk"
  | "elathalam"
  | "sadya"
  | "puttu-steam"
  | "chenda"
  | "kannadi"
  | "mohini1"
  | "mohini2"
  | "maveli-welcome";

/** `height` for glyphs that are not square (sadya is 220 × 132); defaults to `size`. */
export type GlyphProps = { name: GlyphName; size: number; height?: number; className?: string };

export type Crumb = { label: string; href?: string };

export type PlaceCrumbsProps = { lang: Lang; trail: Crumb[]; className?: string };

export type PlaceTitleProps = {
  lang: Lang;
  eyebrow: string;
  title: string;
  /** The name awaits a check: the "?" mark follows it. */
  titleAwaiting?: boolean;
  summary?: string;
  /** Drawn next to the title (10: the elathalam). */
  glyph?: GlyphName;
  children?: ReactNode;
};

export type InChargeProps = { lang: Lang; rungs: ChainRung[]; className?: string };

/** One term in a place page's term menu; no `href` = not on the API yet (listed, cannot be opened). */
type TermOption = { id: string; label: string; selected: boolean; href?: string };

export type TermPillProps = { lang: Lang; term: string; options?: TermOption[]; className?: string };

export type AvatarProps = { text: string; photo?: string | null; className?: string };

export type PartyTagProps = { lang: Lang; party: PartyRef; className?: string };

export type PersonRowProps = { lang: Lang; person: PersonData; former?: boolean; className?: string };

export type LevelRowsProps = { lang: Lang; people: PersonData[]; className?: string };

export type LinkRowsProps = { lang: Lang; rows: LinkRowData[]; className?: string };

export type LinkRowProps = { lang: Lang; row: Omit<LinkRowData, "id">; mark?: string; className?: string };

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

type WardTile = { number: number; label: string; caption: string; href: string };

export type WardGridProps = {
  tiles: WardTile[];
  /** The ward member's avatar text ("WC" councillor, "WM" member). */
  avatar: string;
  searchLabel: string;
  placeholder: string;
  /** Text when no ward matches, with "{query}" in it. */
  noMatch: string;
};

type FundsRow = LocalBodyPlace["funds"]["rows"][number];

export type FundsCardsProps = { lang: Lang; rows: FundsRow[]; className?: string };

export type RipeningCardProps = {
  lang: Lang;
  title?: string;
  body: string;
  link: { label: string; href: string };
  className?: string;
};

export type PlaceFootnoteProps = {
  lang: Lang;
  className?: string;
  /** The record the page is about, for "Report an error" (the page path is sent either way). */
  recordId?: string;
  /** The record behind the "What changed" link (an API ID), where the page is about one. */
  changesId?: string;
};

export type SceneHeroProps = { art: "palm" | "halwa"; label: string; className?: string };

export type MiniHeroProps = { lang: Lang; className?: string };

/** `election`: the earlier term chosen in the term menu (`?election=`), null for the current one. */
export type AssemblyPageProps = { lang: Lang; place: AssemblyConstituency; election: Election | null };
export type LokSabhaPageProps = { lang: Lang; place: LokSabhaPlace; election: Election | null };
export type LocalBodyPageProps = { lang: Lang; kind: "municipality" | "corporation" | "panchayat"; place: LocalBodyPlace };
export type WardPageProps = { lang: Lang; ward: Ward };
