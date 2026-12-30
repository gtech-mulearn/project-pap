// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ministerFixture, mpFixture, personFixture as person } from "@/lib/person/person.fixture";
import { PositionSection } from "./PositionSection";

afterEach(cleanup);

describe("PositionSection", () => {
  it("names the office and its duties for this seat", () => {
    render(<PositionSection lang="en" person={person} elections={[]} />);
    expect(screen.getByRole("heading", { name: "MLA, Kalamassery" })).toBeTruthy();
    expect(screen.getByText("Represents Kalamassery in the Kerala Legislative Assembly")).toBeTruthy();
  });

  it("gives each current office its own card, with its description, dates and source", () => {
    render(<PositionSection lang="en" person={{ ...ministerFixture, mp: null, localBodyCount: null }} elections={[]} />);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["MLA, Kalamassery", "Minister, Keralam"]);
    const mla = within(screen.getByRole("region", { name: "MLA, Kalamassery" }));
    // The page header shows this office's date, so its card does not repeat it.
    expect(mla.queryByText(/Since/)).toBeNull();
    expect(mla.queryByText(/Fisheries/)).toBeNull();
    const minister = within(screen.getByRole("region", { name: "Minister, Keralam" }));
    expect(minister.getByText("Minister for Fisheries, Harbour Engineering and Social Justice")).toBeTruthy();
    expect(minister.getByText("Member of the state Council of Ministers")).toBeTruthy();
    expect(minister.getByText("Since 18 May 2026")).toBeTruthy();
    expect(minister.getByRole("link", { name: /Council of Ministers, Kerala/ }).getAttribute("href")).toBe("/source/0393c5e92b20");
  });

  it("says a source's title is not added yet, never its raw code", () => {
    const [mla, minister] = ministerFixture.offices;
    const offices = [mla, { ...minister, sources: [{ id: "abc123def456", title: null }] }];
    render(<PositionSection lang="en" person={{ ...ministerFixture, offices }} elections={[]} />);
    expect(screen.getByRole("link", { name: "Title not added yet" }).getAttribute("href")).toBe("/source/abc123def456");
    expect(screen.queryByText(/abc123def456/)).toBeNull();
  });

  it("keeps one card, without dates or source, for a person with one office", () => {
    render(<PositionSection lang="en" person={{ ...person, mp: null, localBodyCount: null }} elections={[]} />);
    expect(screen.getAllByRole("region")).toHaveLength(1);
    expect(screen.queryByText(/Since/)).toBeNull();
    expect(screen.queryByText(/Source/)).toBeNull();
  });

  it("links the MP, with their party, and the local bodies of the seat", () => {
    render(<PositionSection lang="en" person={person} elections={[]} />);
    const mp = screen.getByRole("link", { name: /Hibi Eden/ });
    expect(mp.getAttribute("href")).toBe("/mp/hibi-eden");
    expect(mp.textContent).toContain("MP, Ernakulam");
    expect(mp.textContent).toContain("INC");
    const local = screen.getByRole("link", { name: /Heads of the 6 local bodies/ });
    expect(local.getAttribute("href")).toBe("/place/kalamassery");
    expect(local.textContent).toContain("Municipalities and grama panchayats in Kalamassery");
  });

  it("does not claim municipalities for a seat of panchayats only", () => {
    render(<PositionSection lang="en" person={{ ...person, localBodyCounts: { gp: 6 } }} elections={[]} />);
    expect(screen.getByText("Local bodies in Kalamassery")).toBeTruthy();
  });

  it("lists the elections after the offices, before the other representatives (#131)", () => {
    const election = { id: "c", year: 2026, name: { en: "Kerala Assembly 2026", ml: "" }, seat: { en: "Kalamassery", ml: "" }, party: null, partyAwaiting: false, won: true, marginVotes: null, polled: null, votes: null, href: "/results/c" };
    render(<PositionSection lang="en" person={ministerFixture} elections={[election]} />);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "MLA, Kalamassery",
      "Minister, Keralam",
      "Elections",
      "Other representatives for Kalamassery",
    ]);
  });

  it("draws no empty rows when the API has neither", () => {
    render(<PositionSection lang="en" person={{ ...person, mp: null, localBodyCount: null }} elections={[]} />);
    expect(screen.queryByRole("heading", { name: /Other representatives/ })).toBeNull();
  });

  it("on an MP's page, names the Lok Sabha office, its duties and the assembly seats inside it", () => {
    render(<PositionSection lang="en" person={mpFixture} elections={[]} />);
    expect(screen.getByRole("heading", { name: "MP, Ernakulam" })).toBeTruthy();
    expect(screen.getByText("Parliament · Lok Sabha election 2024")).toBeTruthy();
    expect(screen.getByText("Represents Ernakulam in the Lok Sabha")).toBeTruthy();
    expect(screen.getByText(/Recommends works under MPLADS/)).toBeTruthy();
    const seats = screen.getByRole("link", { name: /7 assembly constituencies/ });
    expect(seats.getAttribute("href")).toBe("/place/ernakulam-lok-sabha");
    expect(seats.textContent).toContain("Each has its own MLA");
    expect(screen.queryByText(/Kerala Legislative Assembly/)).toBeNull();
    expect(screen.queryByText(/local bodies/)).toBeNull();
  });
});
