import { describe, expect, it } from "vitest";
import { GLANCE_TILT, tapGlanceCard } from "./glance-card.logic";

describe("tapGlanceCard", () => {
  it("turns the piece over and back again", () => {
    expect(tapGlanceCard("people", false).flipped).toBe(true);
    expect(tapGlanceCard("people", true).flipped).toBe(false);
  });

  it("plays the effects on every tap, including the tap that turns it back", () => {
    expect(tapGlanceCard("bag", false).effects).toEqual({ cardBounce: true, coins: true });
    expect(tapGlanceCard("bag", true).effects).toEqual({ cardBounce: true, coins: true });
  });

  it("spills coins only from the two money cards", () => {
    expect(tapGlanceCard("bag", false).effects.coins).toBe(true);
    expect(tapGlanceCard("hand", false).effects.coins).toBe(true);
    expect(tapGlanceCard("people", false).effects.coins).toBe(false);
    expect(tapGlanceCard("papers", false).effects.coins).toBe(false);
  });

  it("bounces every card but the couple, whose figures bounce instead", () => {
    expect(tapGlanceCard("people", false).effects.cardBounce).toBe(false);
    expect(tapGlanceCard("papers", false).effects.cardBounce).toBe(true);
  });
});

describe("GLANCE_TILT", () => {
  it("fans the columns out: left cards tilt left, right cards tilt right", () => {
    expect([GLANCE_TILT.people, GLANCE_TILT.bag]).toEqual(["left", "left"]);
    expect([GLANCE_TILT.papers, GLANCE_TILT.hand]).toEqual(["right", "right"]);
  });
});
