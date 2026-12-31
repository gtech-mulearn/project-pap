import type { MapShapes } from "@/lib/api/types";
import { ERNAKULAM, stepInto, type MapStep } from "./map-steps";

/** Longitude, then latitude, as in the shapes. */
type Point = [number, number];
type Shape = MapShapes["features"][number]["geometry"];

/** Even-odd rule: a line going east from the point crosses the ring an odd number of times. */
function inRing([x, y]: Point, ring: number[][]): boolean {
  let inside = false;
  ring.forEach(([ax, ay], i) => {
    const [bx, by] = ring.at(i - 1)!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  });
  return inside;
}

/** The first ring of each polygon is its outline, the others are holes in it. */
const contains = (shape: Shape, point: Point) =>
  shape.coordinates.some(([outline, ...holes]) => inRing(point, outline) && !holes.some((hole) => inRing(point, hole)));

/**
 * The places around a point, from Ernakulam down to its ward. It stops at the last place with a shape around the point:
 * Ernakulam alone means the point is outside the area with shapes. Runs in the browser, so the point is sent nowhere.
 */
export async function locate(point: Point, readShapes: (inside: MapStep) => Promise<MapShapes>): Promise<MapStep[]> {
  const steps = [ERNAKULAM];
  for (let here = ERNAKULAM; here.inside; ) {
    const found = (await readShapes(here)).features.find(({ geometry }) => contains(geometry, point));
    if (!found) break;
    here = stepInto(found.properties, here);
    steps.push(here);
  }
  return steps;
}
