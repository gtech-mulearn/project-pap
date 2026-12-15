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
