import { describe, expect, it } from "vitest";
import { licenceWords, shapePath } from "./RecordFiles";

const square = [
  [76.0, 10.0],
  [76.1, 10.0],
  [76.1, 10.1],
  [76.0, 10.1],
  [76.0, 10.0],
];

describe("boundary preview", () => {
  it("draws a Polygon, a Feature, a one-feature collection and a MultiPolygon", () => {
    const polygon = { type: "Polygon", coordinates: [square] };
    const path = shapePath(polygon);
    expect(path).toMatch(/^M.*Z$/);
    expect(shapePath({ type: "Feature", geometry: polygon })).toBe(path);
    expect(shapePath({ type: "FeatureCollection", features: [{ type: "Feature", geometry: polygon }] })).toBe(path);
    expect(shapePath({ type: "MultiPolygon", coordinates: [[square], [square]] })!.split("M")).toHaveLength(3);
  });

  it("fits the shape inside the box, north up", () => {
    const nums = shapePath({ type: "Polygon", coordinates: [square] })!.match(/-?\d+(\.\d+)?/g)!.map(Number);
    expect(Math.min(...nums)).toBeGreaterThanOrEqual(5);
    expect(Math.max(...nums)).toBeLessThanOrEqual(195);
  });

  it("refuses what is not one polygon shape", () => {
    expect(shapePath({ type: "Point", coordinates: [76, 10] })).toBeNull();
    expect(shapePath({ type: "FeatureCollection", features: [] })).toBeNull();
    expect(shapePath({ type: "Polygon", coordinates: [[[76, 10], ["x", 10], [76, 11]]] })).toBeNull();
    expect(shapePath(null)).toBeNull();
  });
});

describe("photo licence", () => {
  it("marks an unknown licence as not shown publicly", () => {
    expect(licenceWords("unknown")).toBe("Unknown: not shown publicly");
    expect(licenceWords("")).toBe("Unknown: not shown publicly");
    expect(licenceWords("cc_by_4")).not.toMatch(/not shown/);
  });
});
