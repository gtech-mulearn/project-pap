// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import type { PersonFund, PersonProject } from "@/lib/person";
import { mpFixture, personFixture } from "@/lib/person/person.fixture";
import { FundsSection } from "./FundsSection";

afterEach(cleanup);

const fund = (id: string, year: number, name: string, allocated: number | null, sanctioned: number | null): PersonFund => ({
  id,
  year,
  fund: { id, group: "mla", name: { en: name } },
  allocatedPaise: allocated,
  sanctionedPaise: sanctioned,
  releasedPaise: null,
});
// Test records only; the live API has no fund positions yet.
const funds = [
  fund("adf-26", 2026, "Asset development fund", 5_00_00_000_00, 4_20_00_000_00),
  fund("sdf-26", 2026, "Special development fund", 75_00_000_00, null),
  fund("adf-25", 2025, "Asset development fund", 5_00_00_000_00, 5_00_00_000_00),
];
const work = (id: string, group: string): PersonProject => ({
  id,
  title: { en: id },
  status: "in_progress",
  fund: { group, name: { en: group } },
  sanctionedPaise: null,
  sourceId: null,
});

describe("FundsSection", () => {
  it("says the funds are not added while the API has none", () => {
    render(<FundsSection lang="en" person={personFixture} funds={null} projects={[]} />);
    expect(screen.getByText("The MLA funds for Kalamassery have not been added yet.")).toBeTruthy();
  });

  it("shows the latest year's funds with allocated and sanctioned money, never spent", () => {
    render(<FundsSection lang="en" person={personFixture} funds={funds} projects={[]} />);
    expect(screen.getByRole("radio", { name: "2026-27" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("heading", { name: "MLA funds, 2026-27" })).toBeTruthy();
    expect(screen.getByText("₹5 Cr allocated · ₹4.2 Cr sanctioned")).toBeTruthy();
    expect(screen.getByText("₹75 L allocated")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/spent/i);
  });

  it("switches year from its chip", async () => {
    const user = userEvent.setup();
    render(<FundsSection lang="en" person={personFixture} funds={funds} projects={[]} />);
    await user.click(screen.getByRole("radio", { name: "2025-26" }));
    expect(screen.getByRole("heading", { name: "MLA funds, 2025-26" })).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("links to the works paid from these funds, and leaves the row out when there are none", () => {
    const { rerender } = render(
      <FundsSection lang="en" person={personFixture} funds={funds} projects={[work("a", "mla"), work("b", "mla"), work("c", "mp")]} />,
    );
    const link = screen.getByRole("link", { name: /See the 2 projects from these funds/ });
    expect(link.getAttribute("href")).toBe(`/mla/${personFixture.slug}/projects`);
    rerender(<FundsSection lang="en" person={personFixture} funds={funds} projects={[work("c", "mp")]} />);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("shows an MP's MPLADS with the MP heading and note, filled by the share released (14d)", () => {
    const mplads: PersonFund = {
      id: "mplads-26",
      year: 2026,
      fund: { id: "pap-scheme:in/mplads", group: "mp_fund", name: { en: "Members of Parliament Local Area Development Scheme" } },
      allocatedPaise: 5_00_00_000_00,
      sanctionedPaise: null,
      releasedPaise: 2_50_00_000_00,
    };
    const { container } = render(<FundsSection lang="en" person={mpFixture} funds={[mplads]} projects={[work("w", "mp_fund")]} />);
    expect(screen.getByRole("heading", { name: "MP fund, 2026-27" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "MPLADS" })).toBeTruthy();
    expect(screen.getByText("₹5 Cr allocated · ₹2.5 Cr released")).toBeTruthy();
    expect(screen.getByText(/MPLADS is ₹5 Cr a year for each MP/)).toBeTruthy();
    expect(container.querySelector('[style="width: 50%;"]')).toBeTruthy();
    expect(screen.getByRole("link", { name: /See the 1 project/ }).getAttribute("href")).toBe("/mp/hibi-eden/projects");
  });

  it("says an MP's funds are not added while the API has none", () => {
    render(<FundsSection lang="en" person={mpFixture} funds={null} projects={[]} />);
    expect(screen.getByText("The MP funds for Ernakulam have not been added yet.")).toBeTruthy();
  });
});
