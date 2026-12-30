/** Spread this far, the area under the fingers opens. */
export const OPEN_AT = 1.4;
/** Pinched this far, the level above opens. */
const CLOSE_AT = 0.75;
/** How far wards, the last level, can be enlarged to read small ones. */
const MAX_SCALE = 8;
/** A map this close to its fitted size counts as fitted. */
export const FITTED = 1.05;

/**
 * Where a pinch takes the opened map. Scales are against the size at which the level fits its space (1). `free` is the
 * ward level: it has nothing to open, so it zooms on. A pinch that starts on an enlarged map only brings it back to
 * its fitted size; the next one goes up a level.
 */
export function pinchTo({ start, total, free }: { start: number; total: number; free: boolean }): { scale: number; go: "in" | "out" | null } {
  const wanted = start * total;
  const fitted = start <= FITTED;
  if (!free && total > 1 && wanted >= OPEN_AT) return { scale: OPEN_AT, go: "in" };
  if (fitted && wanted <= CLOSE_AT) return { scale: CLOSE_AT, go: "out" };
  return { scale: Math.min(free ? MAX_SCALE : OPEN_AT, Math.max(fitted ? CLOSE_AT : 1, wanted)), go: null };
}
