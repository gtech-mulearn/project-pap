import { describe, expect, it } from "vitest";
import { codesToAccept, withAccepted, type SaveWarning } from "./parts";

const w = (code: string, needs_accepting: boolean): SaveWarning => ({ code, field: null, message: code, links: [], needs_accepting });

describe("warnings before a save", () => {
  it("accepts only the warnings that need accepting", () => {
    expect(codesToAccept([w("changes_verified", true), w("malayalam_name_missing", false), w("similar_person", true)])).toEqual(["changes_verified", "similar_person"]);
    expect(codesToAccept(undefined)).toEqual([]);
  });

  it("adds accept_warnings only when there is something to accept", () => {
    expect(withAccepted({ reason: "r" }, [])).toEqual({ reason: "r" });
    expect(withAccepted({ reason: "r" }, ["hides_public_page"])).toEqual({ reason: "r", accept_warnings: ["hides_public_page"] });
  });
});
