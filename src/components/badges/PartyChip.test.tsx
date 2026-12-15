// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PartyChip } from "./PartyChip";

afterEach(cleanup);

describe("PartyChip", () => {
  it("shows the short name on its alliance colour", () => {
    render(<PartyChip party="IUML" />);
    expect(screen.getByText("IUML").className).toContain("bg-party-udf");
  });

  it("uses ink text on NDA saffron (white fails contrast)", () => {
    render(<PartyChip party="BJP" />);
    expect(screen.getByText("BJP").className).toContain("text-party-nda-foreground");
  });

  it("fills an unknown party with its automatic colour", () => {
    render(<PartyChip party="SDPI" />);
    expect(screen.getByText("SDPI").style.backgroundColor).toBe("rgb(35, 116, 149)");
  });
});
