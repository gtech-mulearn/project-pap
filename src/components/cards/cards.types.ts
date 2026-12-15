import type { CSSProperties, ReactNode } from "react";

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
