import { describe, expect, it } from "vitest";
import { initials } from "./initials";

describe("initials", () => {
  it("takes the first and last words", () => {
    expect(initials("V.E Abdul Gafoor")).toBe("VG");
    expect(initials("Hibi Eden")).toBe("HE");
  });

  it("handles one word and empty names", () => {
    expect(initials("uma")).toBe("U");
    expect(initials("  ")).toBe("");
  });
});
