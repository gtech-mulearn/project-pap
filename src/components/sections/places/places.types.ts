import type { ReactNode } from "react";
import type { GlyphName } from "@/components/art";
import type { PartyRef } from "@/data/parties";
import type { AssemblyConstituency, LinkRowData, LocalBodyPlace, LokSabhaPlace, Ward } from "@/data/places";
import type { Election } from "@/lib/elections";
import type { Lang, Localized } from "@/lib/i18n";

/** One "In charge here" rung or person, as the API adapters give it. */
export type ChainRung = AssemblyConstituency["chain"][number];
type PersonData = AssemblyConstituency["people"][number];

/** `lang`: the label's language, when it is not the page's. */
export type Crumb = { label: string; href?: string; lang?: Lang };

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

export type SceneHeroProps = { label: string; className?: string };

export type MiniHeroProps = { lang: Lang; art: "nets" | "palm"; className?: string };

/** The one header of every place page (#247): the picture band, the way back, the name, the term and "Save as my area". */
export type PlaceHeaderProps = PlaceTitleProps & {
  /** The ward page (Figma 10) has no picture. */
  art?: MiniHeroProps["art"];
  trail: Crumb[];
  term: Omit<TermPillProps, "lang" | "className">;
  area: { path: string; name: Localized };
};

/** `election`: the earlier term chosen in the term menu (`?election=`), null for the current one. */
export type AssemblyPageProps = { lang: Lang; place: AssemblyConstituency; election: Election | null };
export type LokSabhaPageProps = { lang: Lang; place: LokSabhaPlace; election: Election | null };
export type LocalBodyPageProps = { lang: Lang; kind: "municipality" | "corporation" | "panchayat"; place: LocalBodyPlace };
export type WardPageProps = { lang: Lang; ward: Ward };
