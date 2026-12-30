import { expect, it } from "vitest";
import { pinchTo } from "./pinch-zoom";

it("follows the fingers, then opens the area or the level above", () => {
  expect(pinchTo({ start: 1, total: 1.2, free: false })).toEqual({ scale: 1.2, go: null });
  expect(pinchTo({ start: 1, total: 1.5, free: false }).go).toBe("in");
  expect(pinchTo({ start: 1, total: 0.7, free: false }).go).toBe("out");
});

it("does not open an area when pinching out of an enlarged map, as after a level could not be read", () => {
  expect(pinchTo({ start: 2, total: 0.9, free: false }).go).toBeNull();
  expect(pinchTo({ start: 2, total: 0.4, free: false })).toEqual({ scale: 1, go: null });
});

it("enlarges wards up to a limit, and never opens one", () => {
  expect(pinchTo({ start: 1, total: 3, free: true })).toEqual({ scale: 3, go: null });
  expect(pinchTo({ start: 4, total: 10, free: true })).toEqual({ scale: 8, go: null });
});

it("brings an enlarged map back to its size before going up a level", () => {
  expect(pinchTo({ start: 3, total: 0.1, free: true })).toEqual({ scale: 1, go: null });
  expect(pinchTo({ start: 1, total: 0.1, free: true }).go).toBe("out");
});
