/** Cursor trail tuning. */

/** A new star every this many pixels of cursor travel. */
export const SPAWN_DISTANCE_PX = 16;
/** How long a star lives while it fades and shrinks away. */
export const LIFETIME_MS = 600;
/** Star size (tip to tip) when it is born; it shrinks to 0. */
export const STAR_SIZE_PX = 10;
/** Most stars alive at once; the oldest goes first. */
export const MAX_STARS = 40;
/** Star colours, in order, as theme CSS variables (globals.css). */
export const TRAIL_COLOUR_VARS = ["--trail-red", "--trail-yellow", "--trail-green", "--trail-yellow-light"] as const;
