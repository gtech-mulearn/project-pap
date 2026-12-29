// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import type { PersonProject } from "@/lib/person";
import { mpFixture, personFixture } from "@/lib/person/person.fixture";
import { ProjectsSection } from "./ProjectsSection";

afterEach(cleanup);

const person = { ...personFixture, projectCount: 3 };
const project = (id: string, group: string, fund: string, status: PersonProject["status"], paise: number | null): PersonProject => ({
  id,
  title: { en: `Work ${id}` },
  status,
  fund: { group, name: { en: fund } },
  sanctionedPaise: paise,
});
// Test records only; the live API has no works yet.
const projects = [
  project("a", "mla", "MLA fund", "in_progress", 35_000_000_00),
  project("b", "mp", "MP fund", "completed", 48_00_000_00),
  project("c", "mla", "MLA fund", "stalled", null),
];

describe("ProjectsSection", () => {
  it("says the works are not added while the API has none", () => {
    render(<ProjectsSection lang="en" person={personFixture} projects={[]} />);
    expect(screen.getByText(/^No projects proposed by the MLA or paid from the MLA fund have been added for Kalamassery yet\./)).toBeTruthy();
    // The MP's works in the seat are on the seat's page (#47).
    expect(screen.getByRole("link", { name: "Works from other funds are on the seat's page." }).getAttribute("href")).toBe("/place/kalamassery");
  });

  it("lists every work with its fund, sanctioned money, status and project page", () => {
    render(<ProjectsSection lang="en" person={person} projects={projects} />);
    const row = screen.getByRole("link", { name: /Work a/ });
    expect(row.getAttribute("href")).toBe("/projects/a");
    expect(row.textContent).toContain("MLA fund · ₹3.5 Cr sanctioned");
    expect(row.textContent).toContain("In progress");
    expect(screen.getByRole("link", { name: /Work b/ }).textContent).toContain("₹48 L sanctioned");
  });

  it("shows one fund's works from its chip", async () => {
    const user = userEvent.setup();
    render(<ProjectsSection lang="en" person={person} projects={projects} />);
    expect(screen.getByRole("radio", { name: "All 3" }).getAttribute("aria-checked")).toBe("true");
    await user.click(screen.getByRole("radio", { name: "MLA fund 2" }));
    expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(2);
  });

  it("names the MP fund in Malayalam on an MLA's chip and rows, and keeps the API's name when it has one (#71)", () => {
    const scheme = "Members of Parliament Local Area Development Scheme";
    const works = [project("a", "mp_fund", scheme, "completed", null)];
    const { rerender } = render(<ProjectsSection lang="ml" person={person} projects={works} />);
    expect(screen.getByRole("radio", { name: "എം.പി.ലാഡ്സ് 1" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Work a/ }).textContent).toContain("എം.പി.ലാഡ്സ്");
    expect(document.body.textContent).not.toContain(scheme);

    rerender(<ProjectsSection lang="en" person={person} projects={works} />);
    expect(screen.getByRole("radio", { name: `${scheme} 1` })).toBeTruthy();

    const named = [{ ...works[0], fund: { group: "mp_fund", name: { en: scheme, ml: "പരീക്ഷണ പേര്" } } }];
    rerender(<ProjectsSection lang="ml" person={person} projects={named} />);
    expect(screen.getByRole("radio", { name: "പരീക്ഷണ പേര് 1" })).toBeTruthy();
  });

  it("lists only an MP's MP fund works, under one heading and with no chips (14c)", () => {
    const mp = { ...mpFixture, projectCount: 3 };
    const works = [
      project("m1", "mp_fund", "Members of Parliament Local Area Development Scheme", "completed", 48_00_000_00),
      project("m2", "state", "State budget", "in_progress", null),
    ];
    const { container } = render(<ProjectsSection lang="en" person={mp} projects={works} />);
    expect(screen.getByRole("heading", { name: "MP fund works · 1" })).toBeTruthy();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByRole("link", { name: /Work m2/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Work m1/ }).textContent).toContain("MP fund · ₹48 L sanctioned");
    expect(container.querySelector('img[src="/art/glyphs/chenda.svg"]')).toBeTruthy();
  });

  it("says an MP's works are not added when the seat has none from the MP fund", () => {
    const mp = { ...mpFixture, projectCount: 1 };
    render(<ProjectsSection lang="en" person={mp} projects={[project("s", "state", "State budget", "completed", null)]} />);
    expect(screen.getByText("The projects for Ernakulam have not been added yet.")).toBeTruthy();
  });
});
