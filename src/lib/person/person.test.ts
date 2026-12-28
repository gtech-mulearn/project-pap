import { describe, expect, it } from "vitest";
import type { CoverageEntry, PersonListItem } from "@/lib/api/types";
import { countMlas, countSources, hasLocalBodies, sourceIds } from "./person";

describe("countSources", () => {
  it("counts each source record once, however deep its facts sit", () => {
    const person = {
      name: { en: { claim_id: "a", source: "s1", value: "Name" }, ml: { claim_id: "b", source: "s1", value: "പേര്" } },
      offices: [{ party: { claim_id: "c", source: "s2", value: {} }, start_on: { claim_id: "d", source: "s3" } }],
      slug: "x",
    };
    expect(countSources(person)).toBe(3);
  });

  it("ignores objects that are not facts", () => {
    expect(countSources({ source: "not-a-fact", list: [] })).toBe(0);
  });
});

describe("sourceIds", () => {
  it("lists each cited source once, in the order the facts cite them", () => {
    const fact = (source: string) => ({ claim_id: `c-${source}`, source, value: 1 });
    expect(sourceIds({ name: fact("b"), offices: [{ party: fact("a") }, { party: fact("b") }] })).toEqual(["b", "a"]);
  });
});

describe("countMlas (#48)", () => {
  const row = (seat: number, is_current = true) =>
    ({ place: { id: `ac:${seat}` }, is_current }) as Pick<PersonListItem, "place" | "is_current">;

  it("counts each seat with a sitting MLA once", () => {
    expect(countMlas([row(74), row(75), row(75), row(76, false)])).toBe(2);
    expect(countMlas([])).toBe(0);
  });
});

describe("hasLocalBodies (#48)", () => {
  const seat = (local_body_count: number, state?: CoverageEntry["state"], dataset = "local_bodies") => ({
    summary: { local_body_count },
    coverage: state ? [{ dataset, state, last_checked_at: null, recorded_for: null }] : [],
  });

  it("is true when some are on record", () => {
    expect(hasLocalBodies(seat(6))).toBe(true);
  });

  it("takes 0 as real only when the register says the local bodies are complete", () => {
    expect(hasLocalBodies(seat(0, "available"))).toBe(true);
    expect(hasLocalBodies(seat(0))).toBe(false);
    expect(hasLocalBodies(seat(0, "partial"))).toBe(false);
    expect(hasLocalBodies(seat(0, "not_added_yet"))).toBe(false);
    expect(hasLocalBodies(seat(0, "available", "wards"))).toBe(false);
  });
});
