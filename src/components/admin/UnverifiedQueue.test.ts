import { describe, expect, it } from "vitest";
import { toVerify } from "./UnverifiedQueue";

describe("To verify", () => {
  it("lists a record's waiting values' sources and the claims shown (a real person row)", () => {
    const row = {
      id: "pap-person:01a241c1-e894-750e-9803-0eb1fc019d44",
      label: "A A Chandravalli",
      verification: { verified: 0, not_verified: 2 },
      values: {
        gender_code: { value: null, verified: null },
        "name.en": { claim_id: "c-en", source: "02655b3dc03f", value: "A A Chandravalli", verified: false },
        "name.ml": { claim_id: "c-ml", source: "02655b3dc03f", value: "എ എ ചന്ദ്രവല്ലി", verified: false },
        honorific: { claim_id: "c-h", source: "aaaaaaaaaaaa", value: "Smt.", verified: true },
      },
    };
    expect(toVerify(row, "person")).toEqual({
      id: row.id,
      kind: "person",
      label: "A A Chandravalli",
      unverified: 2,
      sources: ["02655b3dc03f"],
      expected: { "name.en": "c-en", "name.ml": "c-ml" },
    });
  });
});
