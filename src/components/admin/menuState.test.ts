import { describe, expect, it } from "vitest";
import { groupOpen, readMenu } from "./menuState";

describe("side menu state", () => {
  it("shows the menu when nothing, or nonsense, is saved", () => {
    for (const raw of [null, "", "not json", "null", "[]", '{"collapsed":"yes","groups":{"places":1}}']) {
      expect(readMenu(raw)).toEqual({ collapsed: false, groups: {}, rows: 10 });
    }
  });

  it("reads back what was saved", () => {
    expect(readMenu('{"collapsed":true,"groups":{"places":false}}')).toEqual({ collapsed: true, groups: { places: false }, rows: 10 });
    expect(readMenu('{"rows":50}').rows).toBe(50);
    expect(readMenu('{"rows":7}').rows).toBe(10);
  });

  it("opens the current page's group unless the reader closed it", () => {
    const state = readMenu('{"groups":{"places":false,"works":true}}');
    expect(groupOpen(state, "people", true)).toBe(true);
    expect(groupOpen(state, "people", false)).toBe(false);
    expect(groupOpen(state, "places", true)).toBe(false);
    expect(groupOpen(state, "works", false)).toBe(true);
  });
});
