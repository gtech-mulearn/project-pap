import { describe, expect, it } from "vitest";
import { LIFETIME_MS, MAX_STARS, SPAWN_DISTANCE_PX, STAR_SIZE_PX, TRAIL_COLOUR_VARS } from "./cursor-trail.config";
import { addStar, liveStars, makeStar, shouldSpawn, starLook } from "./cursor-trail.logic";

describe("cursor trail", () => {
  it("spawns only after enough travel", () => {
    expect(shouldSpawn(null, 0, 0)).toBe(true);
    expect(shouldSpawn({ x: 0, y: 0 }, SPAWN_DISTANCE_PX - 1, 0)).toBe(false);
    expect(shouldSpawn({ x: 0, y: 0 }, SPAWN_DISTANCE_PX, 0)).toBe(true);
  });

  it("cycles red, yellow, green, light yellow", () => {
    const colours = [0, 1, 2, 3, 4].map((n) => TRAIL_COLOUR_VARS[makeStar(n, 0, 0, 0).colour]);
    expect(colours).toEqual(["--trail-red", "--trail-yellow", "--trail-green", "--trail-yellow-light", "--trail-red"]);
  });

  it("caps live stars at MAX_STARS, dropping the oldest", () => {
    let stars = Array.from({ length: MAX_STARS }, (_, n) => makeStar(n, 0, 0, 0));
    stars = addStar(stars, makeStar(MAX_STARS, 0, 0, 0));
    expect(stars).toHaveLength(MAX_STARS);
    expect(stars[0]?.colour).toBe(makeStar(1, 0, 0, 0).colour);
  });

  it("fades and shrinks to nothing, then is removed", () => {
    const star = makeStar(0, 0, 0, 1000);
    expect(starLook(star, 1000)).toEqual({ size: STAR_SIZE_PX, alpha: 1 });
    expect(starLook(star, 1000 + LIFETIME_MS / 2)).toEqual({ size: STAR_SIZE_PX / 2, alpha: 0.5 });
    expect(liveStars([star], 1000 + LIFETIME_MS - 1)).toHaveLength(1);
    expect(liveStars([star], 1000 + LIFETIME_MS)).toHaveLength(0);
  });
});
