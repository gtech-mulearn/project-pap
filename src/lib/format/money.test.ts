import { describe, expect, it } from "vitest";
import { formatCrore } from "./money";

describe("formatCrore", () => {
  it("keeps up to two decimals and drops them when whole", () => {
    expect(formatCrore(45.25, "en")).toBe("45.25");
    expect(formatCrore(160, "en")).toBe("160");
    expect(formatCrore(5, "ml")).toBe("5");
  });

  it("groups large amounts the Indian way", () => {
    expect(formatCrore(1234567.5, "en")).toBe("12,34,567.5");
  });
});
