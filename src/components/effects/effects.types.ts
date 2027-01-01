import type { ElementType } from "react";
import type { Lang } from "@/lib/i18n";

export type BounceLettersProps = {
  /** The text to split into letters. Also the wrapper's accessible name. */
  text: string;
  /** The wrapper element, e.g. "h1". Defaults to "span". */
  as?: ElementType;
  className?: string;
  /** The text's language, when it is not the page's. */
  lang?: Lang;
};

/** One star of the cursor trail. */
export type Star = {
  x: number;
  y: number;
  /** performance.now() when it was born. */
  born: number;
  /** Index into the trail colour list. */
  colour: number;
  /** Radians. */
  rotation: number;
};

/** One spilled coin: position in px from the spill point, velocity in px/s, rotation in degrees. */
export type Coin = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  spin: number;
  age: number;
};

export type CoinBurstProps = {
  /** Change this number to spill a new handful; 0 spills nothing. */
  burst: number;
  className?: string;
};

/** What a running spill needs from the page; passed in so the loop can be tested without a browser. */
export type CoinBurstHost = {
  addCoin: () => { place: (coin: Coin, opacity: number) => void; remove: () => void };
  requestFrame: (step: (time: number) => void) => number;
  cancelFrame: (id: number) => void;
  random?: () => number;
};
