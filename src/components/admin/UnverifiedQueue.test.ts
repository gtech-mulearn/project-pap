import { describe, expect, it } from "vitest";
import { fromRecord, mainTabs, replacedValue, toVerify, waitedFor } from "./UnverifiedQueue";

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

  it("takes a queued record's name, sources and claims from the record itself", () => {
    const row = { id: "pap-person:1", kind: "person", unverified: 1, waiting_since: "2026-12-18T19:07:02Z" };
    const shown = (value: unknown, claim_id: string, verified: boolean) => ({ value, claim_id, verified, source: "02655b3dc03f", source_kind: null, valid_from: "2026-01-01" });
    const field = (key: string, s: ReturnType<typeof shown> | null) => ({ key, type: "text", label: key, required: false, history: [], shown: s });
    const record = { id: row.id, kind: "person", redirected_from: null, withdrawn: false, withdrawal_history: [], fields: [field("name.en", shown("A A Chandravalli", "c-en", true)), field("name.ml", shown("എ", "c-ml", false)), field("honorific", null)] };
    expect(fromRecord(row, record)).toMatchObject({ label: "A A Chandravalli", sources: ["02655b3dc03f"], expected: { "name.ml": "c-ml" } });
    expect(fromRecord(row, undefined)).toEqual({ id: row.id, kind: "person", unverified: 1, waitingSince: row.waiting_since });
  });

  it("shows the value a waiting one replaced, only when it differs", () => {
    const entry = (chain_seq: number, claim_id: string, value: unknown) => ({ chain_seq, claim_id, value, reason: null, recorded_at: "", recorded_by: null, source: null, source_kind: null, valid_from: null });
    const field = (claim_id: string, history: ReturnType<typeof entry>[]) => ({ key: "name.en", type: "text", label: "Name", required: false, history, shown: { value: "x", claim_id, verified: false, source: null, source_kind: null, valid_from: "" } });
    expect(replacedValue(field("c3", [entry(3, "c3", "Harshan P B"), entry(1, "c1", "Old"), entry(2, "c2", "Harshan PB")]))).toEqual({ value: "Harshan PB" });
    expect(replacedValue(field("c2", [entry(1, "c1", "Same"), entry(2, "c2", "Same")]))).toBeNull();
    expect(replacedValue(field("c1", [entry(1, "c1", "First")]))).toBeNull();
  });

  it("shows the four kinds with the most waiting, and the chosen one", () => {
    const tabs = ["a", "b", "c", "d", "e", "f", "g"].map((code) => ({ code }));
    const codes = (list: { code: string }[]) => list.map((t) => t.code).join("");
    expect(codes(mainTabs(tabs, ""))).toBe("abcd");
    expect(codes(mainTabs(tabs, "f"))).toBe("abcdf");
    expect(codes(mainTabs(tabs.slice(0, 5), ""))).toBe("abcde");
  });

  it("says how long a value has waited", () => {
    const now = Date.parse("2026-12-29T10:00:00Z");
    expect(["2026-12-29T01:00:00Z", "2026-12-28T09:00:00Z", "2026-12-18T09:00:00Z"].map((d) => waitedFor(d, now))).toEqual(["Today", "1 day", "11 days"]);
  });
});
