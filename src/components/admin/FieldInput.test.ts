import { describe, expect, it } from "vitest";
import { amountWords, groupRupees } from "./FieldInput";
import { narrowFor } from "./hints";

describe("amounts", () => {
  it("says an amount in words and groups the figures the Indian way", () => {
    expect(amountWords(12_000_000_000)).toBe("12 crore rupees");
    expect(amountWords(3_500_000_000)).toBe("3.5 crore rupees");
    expect(amountWords(35_00_000_00)).toBe("35 lakh rupees");
    expect(amountWords(350_000)).toBe("3,500 rupees");
    expect(groupRupees("12000000")).toBe("1,20,00,000");
    expect(groupRupees("1200000.5")).toBe("12,00,000.50");
    // Not a valid amount: left as typed, so the message can name it.
    expect(groupRupees("35 lakh")).toBe("35 lakh");
  });
});

describe("choices that fit the form", () => {
  it("narrows a link field's choices once the value it depends on is filled in", () => {
    expect(narrowFor("office_term", "legislature_term_id", {})).toBeNull();
    expect(narrowFor("office_term", "legislature_term_id", { post_id: "pap-post:x" })).toEqual({ for_post: "pap-post:x" });
    expect(narrowFor("contest", "seat_id", { election_id: "pap-election:y" })).toEqual({ for_election: "pap-election:y" });
    expect(narrowFor("party_position", "party_role_id", { party_id: "pap-party:in/inc" })).toEqual({ party_id: "pap-party:in/inc" });
    expect(narrowFor("constituency", "parent_pc_id", { delimitation_year: "2008" })).toEqual({ seat_type_code: "pc", delimitation_year: "2008" });
    expect(narrowFor("local_body", "block_panchayat_id", {})).toEqual({ type_code: "bp" });
    expect(narrowFor("person", "gender_code", {})).toBeNull();
  });
});
