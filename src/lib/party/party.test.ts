import { describe, expect, it } from "vitest";
import { partyColour } from "./party";

describe("partyColour", () => {
  it("colours a configured party by its alliance", () => {
    expect(partyColour("IUML")).toEqual({ kind: "alliance", alliance: "UDF" });
    expect(partyColour("cpi(m)")).toEqual({ kind: "alliance", alliance: "LDF" });
    expect(partyColour("BJP")).toEqual({ kind: "alliance", alliance: "NDA" });
    expect(partyColour("IND")).toEqual({ kind: "alliance", alliance: "NONE" });
  });

  it("gives an unknown party a stable automatic colour", () => {
    const first = partyColour("AAP");
    expect(first.kind).toBe("auto");
    expect(partyColour("AAP")).toEqual(first);
    expect(partyColour("SDPI")).not.toEqual(first);
  });

  it("matches the examples in party-colours.json", () => {
    const fills = ["AAP", "SDPI", "LJD", "CMP"].map((name) => {
      const colour = partyColour(name);
      return colour.kind === "auto" ? colour.fill : null;
    });
    expect(fills).toEqual(["#2cddb1", "#237495", "#7e36ab", "#a3b62b"]);
  });
});
