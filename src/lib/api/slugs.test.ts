import { expect, it } from "vitest";
import { currentWards, findWard, parseWardSlug, wardSlug } from "./slugs";

const ward = (year: number, number: number) => ({ id: `ocd-division/country:in/state:kl/gp:1/delimitation:${year}/ward:${number}` });

it("puts a ward's delimitation year in its address, and reads it back (#58)", () => {
  expect(wardSlug("alangad-grama-panchayat", ward(2025, 11).id)).toBe("alangad-grama-panchayat-2025-ward-11");
  expect(wardSlug("alangad-grama-panchayat", "gp:1/ward:11")).toBeNull();
  expect(parseWardSlug("alangad-grama-panchayat-2025-ward-11")).toEqual({ localBodySlug: "alangad-grama-panchayat", year: 2025, number: 11 });
  expect(parseWardSlug("alangad-ward-11")).toEqual({ localBodySlug: "alangad", year: null, number: 11 });
  for (const slug of ["alangad", "alangad-ward-0", "alangad-ward-x", "-ward-1"]) expect(parseWardSlug(slug)).toBeNull();
});

it("tells apart two delimitations' wards with one number (#58)", () => {
  const wards = [ward(2020, 1), ward(2020, 2), ward(2025, 1)];
  expect(findWard(wards, { year: 2020, number: 1 })).toBe(wards[0]);
  expect(findWard(wards, { year: 2025, number: 1 })).toBe(wards[2]);
  // No year: the newest delimitation only, never an older ward that has the number.
  expect(findWard(wards, { year: null, number: 1 })).toBe(wards[2]);
  expect(findWard(wards, { year: null, number: 2 })).toBeUndefined();
  expect(currentWards(wards)).toEqual([wards[2]]);
  expect(currentWards([])).toEqual([]);
});
