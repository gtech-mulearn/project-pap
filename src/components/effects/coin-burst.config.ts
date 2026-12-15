/** The coin spill on the money glance cards. Distances in CSS pixels, times in milliseconds. */
export const COIN_COUNT = 10;
/** Never more coins than this at once, whatever COIN_COUNT says. */
export const MAX_COINS = 14;
export const COIN_LIFETIME_MS = 900;
/** Downward pull, in px per second squared. */
export const COIN_GRAVITY = 900;
/** Sideways launch speed: each coin gets a random speed up to this, either way. */
export const COIN_SPREAD = 150;
/** Upward launch speed range. */
export const COIN_LIFT_MIN = 220;
export const COIN_LIFT_MAX = 340;
/** Spin, in degrees per second, either way. */
export const COIN_SPIN = 540;
