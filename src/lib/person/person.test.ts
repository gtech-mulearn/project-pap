import { describe, expect, it } from "vitest";
import { countSources, sourceIds } from "./person";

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
