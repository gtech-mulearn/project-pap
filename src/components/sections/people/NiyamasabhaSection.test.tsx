// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { NiyamasabhaSection } from "./NiyamasabhaSection";

afterEach(cleanup);

describe("NiyamasabhaSection", () => {
  it("says Niyamasabha activity is a Phase 2 feature, in both languages", () => {
    render(<NiyamasabhaSection lang="en" />);
    expect(screen.getByText("Phase 2 preview")).toBeTruthy();
    expect(screen.getByText("This is a Phase 2 design. Niyamasabha activity is not part of the first launch.")).toBeTruthy();
    cleanup();
    render(<NiyamasabhaSection lang="ml" />);
    expect(screen.getByText("ഘട്ടം 2 മാതൃക")).toBeTruthy();
  });

  it("shows no sample figures or questions next to a real person", () => {
    render(<NiyamasabhaSection lang="en" />);
    expect(document.body.textContent).not.toMatch(/questions asked|attendance|Q \d/i);
  });
});
