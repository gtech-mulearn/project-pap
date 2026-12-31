import { expect, it } from "vitest";
import type { MapShapes } from "@/lib/api/types";
import { locate } from "./locate";
import type { MapStep } from "./map-steps";

const square = (from: number, to: number) => [[from, from], [to, from], [to, to], [from, to], [from, from]];
const shape = (id: string, type: string, ...polygons: number[][][][]) => ({ id, geometry: { type: "MultiPolygon", coordinates: polygons }, properties: { id, type, slug: id, name: { en: id }, number: 5 } });

const LEVELS: Record<string, unknown[]> = {
  ac: [shape("seat", "assembly_constituency", [square(0, 10)])],
  // Two parts, the first with a hole.
  local_body: [shape("body", "local_body", [square(0, 6), square(2, 4)], [square(8, 9)])],
  ward: [shape("gp:1/delimitation:2025/ward:5", "ward", [square(0, 2)])],
};
const read = async ({ inside }: MapStep) => ({ features: LEVELS[inside!] }) as unknown as MapShapes;
const pathsAt = async (x: number, y: number) => (await locate([x, y], read)).map((step) => step.path);

it("finds every place around a point, down to the ward's page", async () => {
  expect(await pathsAt(1, 1)).toEqual(["/district/ernakulam", "/place/seat", "/place/body", "/ward/body-2025-ward-5"]);
});

it("stops at the last place whose shape is around the point", async () => {
  expect(await pathsAt(8.5, 8.5)).toEqual(["/district/ernakulam", "/place/seat", "/place/body"]);
  expect(await pathsAt(3, 3)).toEqual(["/district/ernakulam", "/place/seat"]); // in the hole
  expect(await pathsAt(20, 1)).toEqual(["/district/ernakulam"]);
});

it("fails when the shapes cannot be read, never as a place not found", async () => {
  await expect(locate([1, 1], () => Promise.reject(new Error("502")))).rejects.toThrow("502");
});
