// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { mpFixture, personFixture as person } from "@/lib/person/person.fixture";
import { PositionSection } from "./PositionSection";

afterEach(cleanup);

describe("PositionSection", () => {
  it("names the office and its duties for this seat", () => {
    render(<PositionSection lang="en" person={person} />);
    expect(screen.getByRole("heading", { name: "MLA, Kalamassery" })).toBeTruthy();
    expect(screen.getByText("Represents Kalamassery in the Kerala Legislative Assembly")).toBeTruthy();
  });

  it("links the MP, with their party, and the local bodies of the seat", () => {
    render(<PositionSection lang="en" person={person} />);
    const mp = screen.getByRole("link", { name: /Hibi Eden/ });
    expect(mp.getAttribute("href")).toBe("/candidate/hibi-eden");
    expect(mp.textContent).toContain("MP, Ernakulam");
    expect(mp.textContent).toContain("INC");
    const local = screen.getByRole("link", { name: /Heads of the 6 local bodies/ });
    expect(local.getAttribute("href")).toBe("/places/kalamassery");
    expect(local.textContent).toContain("Municipalities and grama panchayats in Kalamassery");
  });

  it("does not claim municipalities for a seat of panchayats only", () => {
    render(<PositionSection lang="en" person={{ ...person, localBodyCounts: { gp: 6 } }} />);
    expect(screen.getByText("Local bodies in Kalamassery")).toBeTruthy();
  });

  it("draws no empty rows when the API has neither", () => {
    render(<PositionSection lang="en" person={{ ...person, mp: null, localBodyCount: null }} />);
    expect(screen.queryByRole("heading", { name: /Other representatives/ })).toBeNull();
  });

  it("on an MP's page, names the Lok Sabha office, its duties and the assembly seats inside it", () => {
    render(<PositionSection lang="en" person={mpFixture} />);
    expect(screen.getByRole("heading", { name: "MP, Ernakulam" })).toBeTruthy();
    expect(screen.getByText("Parliament · Lok Sabha election 2024")).toBeTruthy();
    expect(screen.getByText("Represents Ernakulam in the Lok Sabha")).toBeTruthy();
    expect(screen.getByText(/Recommends works under MPLADS/)).toBeTruthy();
    const seats = screen.getByRole("link", { name: /7 assembly constituencies/ });
    expect(seats.getAttribute("href")).toBe("/places/ernakulam-lok-sabha");
    expect(seats.textContent).toContain("Each has its own MLA");
    expect(screen.queryByText(/Kerala Legislative Assembly/)).toBeNull();
    expect(screen.queryByText(/local bodies/)).toBeNull();
  });
});
