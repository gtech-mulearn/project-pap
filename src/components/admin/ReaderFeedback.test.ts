import { describe, expect, it } from "vitest";
import type { RecordDetail } from "@/lib/staff/client";
import { correctingEdits, pageAt } from "./ReaderFeedback";

describe("pageAt", () => {
  it("finds a page inside the API's blocks of 200", () => {
    expect(pageAt(0, 10)).toEqual({ page: 1, block: 0, from: 0 });
    expect(pageAt(190, 10)).toEqual({ page: 20, block: 0, from: 190 });
    expect(pageAt(200, 10)).toEqual({ page: 21, block: 200, from: 0 });
  });
  it("starts at the page that holds the offset when the size changed", () => {
    expect(pageAt(230, 100)).toEqual({ page: 3, block: 200, from: 0 });
  });
});

describe("correctingEdits", () => {
  const entry = (chain_seq: number, claim_id: string, recorded_at: string) => ({ chain_seq, claim_id, recorded_at, value: claim_id });
  const record = {
    fields: [
      { key: "name.en", label: "Name", type: "text", history: [entry(1, "loaded", "2026-12-21"), entry(2, "before", "2026-12-22"), entry(3, "fix", "2026-12-24")] },
      { key: "name.ml", label: "Name (Malayalam)", type: "text", history: [entry(1, "added", "2026-12-25")] },
      { key: "role.en", label: "Role", type: "text", history: [entry(4, "later fix", "2026-12-26"), entry(2, "first", "2026-12-20")] },
    ],
  } as unknown as RecordDetail;
  it("offers only edits that replaced a value after the message came in, newest first", () => {
    expect(correctingEdits(record, "2026-12-23T00:00:00Z").map((e) => e.claimId)).toEqual(["later fix", "fix"]);
  });
});
