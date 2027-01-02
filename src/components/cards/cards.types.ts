import type { CSSProperties, ReactNode } from "react";
import type { Lang } from "@/lib/i18n";
import type { GlyphName } from "@/components/art";

export type FlipCardProps = {
  /** Shown before the first turn. */
  front: ReactNode;
  /** Shown once turned over. */
  back: ReactNode;
  flipped: boolean;
  className?: string;
  /** Where the piece sits, e.g. an illustration's own box. */
  style?: CSSProperties;
};

export type OlaCardProps = {
  lang: Lang;
  href: string;
  /** The record type, e.g. "Candidate affidavit"; left out when unknown. */
  tag?: string;
  title: string;
  /** Who issued the record. */
  issuer?: string;
  /** The official reference code, shown on the leaf. */
  reference?: string;
  /** The "View ›" text. */
  action: string;
  className?: string;
};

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
