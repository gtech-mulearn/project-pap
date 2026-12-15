import { describe, expect, it } from "vitest";
import { graphemes } from ".";

describe("graphemes", () => {
  it("splits English into letters and keeps spaces", () => {
    expect(graphemes("Who runs")).toEqual(["W", "h", "o", " ", "r", "u", "n", "s"]);
  });

  it("keeps a Malayalam letter and its signs together", () => {
    // കു = ക + ു; ക്ക = ക + ് + ക (one joined letter in modern Unicode)
    expect(graphemes("കു")).toEqual(["കു"]);
    expect(graphemes("ക്ക").join("")).toBe("ക്ക");
    expect(graphemes("ആരുടെ").join("")).toBe("ആരുടെ");
  });
});
