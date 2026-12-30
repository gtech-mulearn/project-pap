// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { PersonElection } from "@/lib/person";
import { ElectionsSection } from "./ElectionsSection";

afterEach(cleanup);

const election: PersonElection = {
  id: "contest:2026",
  year: 2026,
  name: { en: "Kerala Assembly", ml: "കേരള നിയമസഭാ തിരഞ്ഞെടുപ്പ്" },
  seat: { en: "Paravur", ml: "പറവൂർ" },
  party: { en: "INC", ml: "INC" },
  partyAwaiting: false,
  won: true,
  marginVotes: 20600,
  polled: { count: 159900, awaiting: false },
  votes: { count: 78658, awaiting: false },
  href: "/results/contest%3A2026",
};
const show = (more: Partial<PersonElection> = {}) => render(<ElectionsSection lang="en" elections={[{ ...election, ...more }]} />);
const card = () => screen.getByRole("link");
const text = () => card().textContent;
const widths = () => [...card().querySelectorAll<HTMLElement>("[style]")].map((bar) => parseFloat(bar.style.width));

describe("ElectionsSection (#131)", () => {
  it("shows the votes polled, the votes and the margin on one scale, and opens the seat's result", () => {
    show();
    expect(screen.getByRole("region", { name: "Elections" })).toBeTruthy();
    expect(text()).toBe("2026Kerala Assembly · Paravur · INC›Total votes polled1,59,900Votes received78,658Won by20,600");
    expect(widths().map((w) => Math.round(w * 10) / 10)).toEqual([100, 49.2, 12.9]);
    expect(card().getAttribute("href")).toBe("/results/contest%3A2026");
  });

  it("hides every bar from screen readers", () => {
    show();
    for (const bar of card().querySelectorAll("[style]")) expect(bar.closest('[aria-hidden="true"]')).toBeTruthy();
  });

  it("says only Won, without a number or bar, when there is no margin", () => {
    show({ marginVotes: null });
    expect(text()).toMatch(/78,658Won$/);
    expect(widths()).toHaveLength(2);
  });

  it("never names a result, or says lost, without a recorded win", () => {
    show({ won: false, marginVotes: null });
    expect(text()).toMatch(/Votes received78,658$/);
    expect(text()).not.toMatch(/won|lost/i);
  });

  it("shows the numbers without bars when the votes polled are missing", () => {
    show({ polled: null });
    expect(text()).toMatch(/INC›Votes received78,658Won by20,600$/);
    expect(widths()).toEqual([]);
  });

  it("leaves the votes out when they are missing", () => {
    show({ votes: null });
    expect(text()).toMatch(/1,59,900Won by20,600$/);
    cleanup();
    show({ polled: null, votes: null, won: false, marginVotes: null, party: null });
    expect(text()).toBe("2026Kerala Assembly · Paravur›");
  });

  it("never draws a bar past the full width", () => {
    show({ polled: { count: 100, awaiting: false } });
    expect(widths()).toEqual([100, 100, 100]);
  });

  it("marks each value that awaits a check", () => {
    show({ partyAwaiting: true, polled: { count: 159900, awaiting: true }, votes: { count: 78658, awaiting: true } });
    expect(screen.getAllByText("Awaiting independent verification")).toHaveLength(3);
  });

  it("draws nothing without elections", () => {
    const { container } = render(<ElectionsSection lang="en" elections={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("is in Malayalam under /ml", () => {
    render(<ElectionsSection lang="ml" elections={[election]} />);
    expect(screen.getByRole("heading", { name: "തിരഞ്ഞെടുപ്പുകൾ" })).toBeTruthy();
    expect(text()).toBe("2026കേരള നിയമസഭാ തിരഞ്ഞെടുപ്പ് · പറവൂർ · INC›ആകെ പോൾ ചെയ്ത വോട്ട്1,59,900ലഭിച്ച വോട്ട്78,658ഭൂരിപക്ഷം20,600");
    expect(card().getAttribute("href")).toBe("/ml/results/contest%3A2026");
  });
});
