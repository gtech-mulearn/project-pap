// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { PersonElection } from "@/lib/person";
import { ElectionsSection } from "./ElectionsSection";

afterEach(cleanup);

const election: PersonElection = {
  id: "contest:2026",
  year: 2026,
  name: { en: "Kerala Assembly 2026", ml: "കേരള നിയമസഭാ തിരഞ്ഞെടുപ്പ് 2026" },
  seat: { en: "Paravur", ml: "പറവൂർ" },
  party: { en: "INC", ml: "INC" },
  partyAwaiting: false,
  won: true,
  marginVotes: 20600,
  votes: { count: 78658, pct: 49.3, awaiting: false },
  href: "/results/contest%3A2026",
};
const card = () => screen.getByRole("link");

describe("ElectionsSection (#131)", () => {
  it("shows a win with its margin and votes, and opens the seat's result", () => {
    render(<ElectionsSection lang="en" elections={[election]} />);
    expect(screen.getByRole("region", { name: "Elections" })).toBeTruthy();
    expect(screen.getByText("Kerala Assembly 2026 · Paravur · INC")).toBeTruthy();
    expect(screen.getByText("Won by 20,600 votes")).toBeTruthy();
    expect(card().textContent).toContain("Votes received78,658 (49.3%)");
    expect(card().getAttribute("href")).toBe("/results/contest%3A2026");
    expect(screen.queryByText("Awaiting independent verification")).toBeNull();
  });

  it("says only Won when there is no margin", () => {
    render(<ElectionsSection lang="en" elections={[{ ...election, marginVotes: null }]} />);
    expect(screen.getByText("Won")).toBeTruthy();
    expect(card().textContent).not.toContain("Won by");
  });

  it("gives no tag, and never says lost, without a recorded win", () => {
    render(<ElectionsSection lang="en" elections={[{ ...election, won: false, marginVotes: null }]} />);
    expect(card().textContent).not.toMatch(/won|lost/i);
    expect(card().textContent).toContain("78,658 (49.3%)");
  });

  it("leaves the votes out when they are missing, and the share when only it is", () => {
    render(<ElectionsSection lang="en" elections={[{ ...election, votes: null }]} />);
    expect(screen.queryByText("Votes received")).toBeNull();
    cleanup();
    render(<ElectionsSection lang="en" elections={[{ ...election, votes: { count: 78658, pct: null, awaiting: false } }]} />);
    expect(card().textContent).toMatch(/78,658$/);
  });

  it("marks votes and a party that await a check", () => {
    render(<ElectionsSection lang="en" elections={[{ ...election, partyAwaiting: true, votes: { ...election.votes!, awaiting: true } }]} />);
    expect(screen.getAllByText("Awaiting independent verification")).toHaveLength(2);
  });

  it("draws nothing without elections", () => {
    const { container } = render(<ElectionsSection lang="en" elections={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("is in Malayalam under /ml", () => {
    render(<ElectionsSection lang="ml" elections={[election]} />);
    expect(screen.getByRole("heading", { name: "തിരഞ്ഞെടുപ്പുകൾ" })).toBeTruthy();
    expect(screen.getByText("കേരള നിയമസഭാ തിരഞ്ഞെടുപ്പ് 2026 · പറവൂർ · INC")).toBeTruthy();
    expect(screen.getByText("20,600 വോട്ടിന്റെ ഭൂരിപക്ഷത്തിൽ വിജയിച്ചു")).toBeTruthy();
    expect(screen.getByText("ലഭിച്ച വോട്ട്")).toBeTruthy();
    expect(card().getAttribute("href")).toBe("/ml/results/contest%3A2026");
  });
});
