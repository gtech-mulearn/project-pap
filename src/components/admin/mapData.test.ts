import { describe, expect, it } from "vitest";
import { changedSettings, fitPaths, type MapValues } from "./mapData";

const now: MapValues = {
  enabled: false,
  levels: ["ac", "local_body", "ward"],
  background: "none",
  use_location: true,
  pin_search: false,
  start_place: null,
  notice: { en: "Provisional", ml: "താൽക്കാലികം" },
};

describe("changedSettings", () => {
  it("sends only what is different", () => {
    expect(changedSettings(now, { enabled: true, background: "none" })).toEqual({ enabled: true });
    expect(changedSettings(now, { start_place: null })).toEqual({});
    expect(changedSettings(now, { notice: { ml: "താൽക്കാലികം", en: "Provisional" } })).toEqual({});
    expect(changedSettings(now, { notice: { ml: "താൽക്കാലികം", en: "Draft" } })).toHaveProperty("notice.en", "Draft");
  });
  it("does not count the order of ticking as a change", () => {
    expect(changedSettings(now, { levels: ["ward", "ac", "local_body"] })).toEqual({});
    expect(changedSettings(now, { levels: ["ward", "ac"] })).toEqual({ levels: ["ward", "ac"] });
  });
});

describe("fitPaths", () => {
  const box = (x: number, y: number) => ({ type: "Polygon", coordinates: [[[x, y], [x + 0.1, y], [x + 0.1, y + 0.1], [x, y]]] });
  const first = (path: string) => /^M(\S+) ([\d.]+)/.exec(path)!.slice(1).map(Number);
  it("draws every shape on one scale, north up", () => {
    const [south, north] = fitPaths([box(76.2, 9.9), box(76.2, 10.1)], 100);
    expect(first(south)[0]).toBe(first(north)[0]);
    expect(first(south)[1]).toBe(95);
    expect(first(north)[1]).toBeLessThan(first(south)[1]);
  });
  it("leaves out what cannot be drawn and keeps the order", () => {
    expect(fitPaths([null, box(76, 10), { type: "Point", coordinates: [76, 10] }], 100).map(Boolean)).toEqual([false, true, false]);
    expect(fitPaths([], 100)).toEqual([]);
  });
  it("takes a file with very many points", () => {
    const ring = Array.from({ length: 300_000 }, (_, i) => [76 + i / 1e6, 10]);
    expect(fitPaths([{ type: "Polygon", coordinates: [ring] }], 100)[0]).toMatch(/^M/);
  });
});
