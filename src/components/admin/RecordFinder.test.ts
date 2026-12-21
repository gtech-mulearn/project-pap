import { describe, expect, it } from "vitest";
import { cellText } from "./RecordFinder";

describe("table cells", () => {
  it("shows the readable label, else the value in words", () => {
    expect(cellText({ value: "female", label: "Female" })).toBe("Female");
    expect(cellText({ value: "Test One" })).toBe("Test One");
    expect(cellText({ value: true })).toBe("Yes");
    expect(cellText({ value: 0 })).toBe("0");
    expect(cellText({ value: null })).toBe("—");
    expect(cellText(undefined)).toBe("—");
  });
});
