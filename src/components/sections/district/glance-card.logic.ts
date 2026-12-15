import type { GlanceKind } from "@/components/art";
import type { GlanceEffects, GlanceTap } from "./district.types";

/** What each card does when tapped, besides flipping (see the plan's card table). */
export const GLANCE_EFFECTS: Record<GlanceKind, GlanceEffects> = {
  people: { cardBounce: false, coins: false },
  papers: { cardBounce: true, coins: false },
  bag: { cardBounce: true, coins: true },
  hand: { cardBounce: true, coins: true },
};

/** Card column in the 2 × 2 grid: the left cards tilt left on hover, the right ones right, so the pair fans out. */
export const GLANCE_TILT: Record<GlanceKind, "left" | "right"> = {
  people: "left",
  papers: "right",
  bag: "left",
  hand: "right",
};

/** Every tap turns the piece over (front to back or back) and plays the card's effects again from the start. */
export function tapGlanceCard(kind: GlanceKind, flipped: boolean): GlanceTap {
  return { flipped: !flipped, effects: GLANCE_EFFECTS[kind] };
}
