import { describe, expect, it } from "vitest";
import type { MapPlace, MapShapes } from "@/lib/api/types";
import { ERNAKULAM, listedPlaces, mapLabel, stepInto, wardsInSeat } from "./map-steps";

const place = (given: Partial<MapPlace>): MapPlace => ({
  id: "x", type: "assembly_constituency", slug: "paravur", name: { en: "Paravur", ml: "പറവൂർ" }, number: 78, local_body_type: null, ...given,
});

it("goes from the district to a ward's page, one level at a time", () => {
  const seat = stepInto(place({}), ERNAKULAM);
  expect(seat).toMatchObject({ path: "/place/paravur", inside: "local_body", name: { ml: "പറവൂർ" } });
  const body = stepInto(place({ type: "local_body", slug: "eloor-municipality", number: null }), seat);
  expect(body).toMatchObject({ path: "/place/eloor-municipality", inside: "ward" });
  const ward = stepInto(place({ type: "ward", id: "gp:1/delimitation:2025/ward:5", slug: "ward-5", number: 5, name: { en: "Kizhakkumpuram" } }), body);
  expect(ward).toMatchObject({ path: "/ward/eloor-municipality-2025-ward-5", inside: null, name: { en: "Ward 5 · Kizhakkumpuram" } });
});

it("writes short names on the map", () => {
  const body = place({ type: "local_body", name: { en: "North Paravur Municipality", ml: "വടക്കൻ പറവൂർ നഗരസഭ" } });
  expect(mapLabel(body)).toEqual({ en: "North Paravur", ml: "വടക്കൻ പറവൂർ" });
  expect(mapLabel(place({ type: "ward", number: 5 }))).toEqual({ en: "5", ml: "5" });
});

describe("listedPlaces", () => {
  const shapes = (drawn: MapPlace[], missing: MapPlace[]) =>
    ({ features: drawn.map((properties) => ({ properties })), missing }) as unknown as MapShapes;

  it("puts a ward without a shape in its place by number", () => {
    const ward = (number: number) => place({ type: "ward", number, name: null });
    const listed = listedPlaces(shapes([ward(1), ward(10), ward(3)], [ward(2)]));
    expect(listed.map((w) => [w.number, w.hasShape])).toEqual([[1, true], [2, false], [3, true], [10, true]]);
  });

  it("sorts local bodies, which have no number, by name", () => {
    const body = (en: string) => place({ type: "local_body", number: null, name: { en } });
    expect(listedPlaces(shapes([body("Maradu"), body("Kumbalam")], [body("Kochi")])).map((b) => b.name?.en)).toEqual(["Kochi", "Kumbalam", "Maradu"]);
  });
});

it("keeps a shared local body's wards in the opened seat, with the split ones and those without a seat on record", () => {
  const ward = (number: number, ...seats: string[]) => ({ properties: { ...place({ type: "ward", number }), assembly_seats: seats.map((id) => ({ id, name: null })) } });
  const kochi = { features: [ward(1, "ac:80"), ward(2, "ac:82"), ward(3, "ac:80", "ac:83"), ward(4)], missing: [] } as unknown as MapShapes;
  const { shapes, seats } = wardsInSeat(kochi, "ac:80");
  expect(shapes.features.map((f) => f.properties.number)).toEqual([1, 3, 4]);
  expect(seats).toBe(3);
});
