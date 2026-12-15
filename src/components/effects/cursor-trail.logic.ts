import { LIFETIME_MS, MAX_STARS, SPAWN_DISTANCE_PX, STAR_SIZE_PX, TRAIL_COLOUR_VARS } from "./cursor-trail.config";
import type { Star } from "./effects.types";

/** True once the cursor has travelled far enough from the last star. */
export function shouldSpawn(last: { x: number; y: number } | null, x: number, y: number): boolean {
  return last === null || Math.hypot(x - last.x, y - last.y) >= SPAWN_DISTANCE_PX;
}

/** The n-th star: colours cycle through the trail list; rotation steps so stars don't line up. */
export function makeStar(n: number, x: number, y: number, now: number): Star {
  return { x, y, born: now, colour: n % TRAIL_COLOUR_VARS.length, rotation: (n * 0.7) % (Math.PI * 2) };
}

/** Adds a star, dropping the oldest ones past MAX_STARS. */
export function addStar(stars: Star[], star: Star): Star[] {
  const next = [...stars, star];
  return next.length > MAX_STARS ? next.slice(next.length - MAX_STARS) : next;
}

/** 0 at birth, 1 at death. */
export function starProgress(star: Star, now: number): number {
  return Math.min(1, Math.max(0, (now - star.born) / LIFETIME_MS));
}

/** Stars still alive at `now`. */
export function liveStars(stars: Star[], now: number): Star[] {
  return stars.filter((s) => starProgress(s, now) < 1);
}

/** Size and opacity at `now`: both go from full to 0. */
export function starLook(star: Star, now: number): { size: number; alpha: number } {
  const left = 1 - starProgress(star, now);
  return { size: STAR_SIZE_PX * left, alpha: left };
}
