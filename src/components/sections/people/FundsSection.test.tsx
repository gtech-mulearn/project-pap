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
      asOf: "2026-12-12",
      isLatest: true,
    };
    const { container } = render(<FundsSection lang="en" person={mpFixture} funds={[mplads]} projects={[work("w", "mp_fund")]} />);
    expect(screen.getByRole("heading", { name: "MP fund" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "MPLADS" })).toBeTruthy();
    expect(screen.getByText("Allocated so far this term: ₹5 Cr, as of 12 Dec 2026 · ₹2.5 Cr released")).toBeTruthy();
    expect(screen.getByText(/MPLADS money is released by the Union government in instalments/)).toBeTruthy();
    expect(container.querySelector('[style="width: 50%;"]')).toBeTruthy();
    expect(screen.getByRole("link", { name: /See the 1 project/ }).getAttribute("href")).toBe("/mp/hibi-eden/projects");
  });

  it("shows one MPLADS card for two statements in one year, and lists the older one (#37)", () => {
    const statement = (id: string, asOf: string, paise: number, isLatest: boolean): PersonFund => ({
      id,
      year: 2026,
      fund: { id: "pap-scheme:in/mplads", group: "mp_fund", name: { en: "MPLADS" } },
      allocatedPaise: paise,
      sanctionedPaise: null,
      releasedPaise: null,
      asOf,
      isLatest,
    });
    render(
      <FundsSection
        lang="en"
        person={mpFixture}
        funds={[statement("4dec", "2026-12-04", 14_700_000_000, false), statement("12dec", "2026-12-12", 14_952_977_400, true)]}
        projects={[]}
      />,
    );
    expect(screen.getAllByRole("heading", { name: "MPLADS" })).toHaveLength(1);
    expect(screen.getByText("Allocated so far this term: ₹14.95 Cr, as of 12 Dec 2026")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Earlier statements" })).toBeTruthy();
    expect(screen.getByText("As of 4 Dec 2026: ₹14.7 Cr")).toBeTruthy();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(document.body.textContent).not.toMatch(/2026-27|a year's|spent/);
  });

  it("says an MP's funds are not added while the API has none", () => {
    render(<FundsSection lang="en" person={mpFixture} funds={null} projects={[]} />);
    expect(screen.getByText("The MP funds for Ernakulam have not been added yet.")).toBeTruthy();
  });
});
