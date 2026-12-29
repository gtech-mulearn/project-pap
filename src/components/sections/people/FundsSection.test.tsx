// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import type { FundAmount } from "@/lib/api/fund-amounts";
import type { PersonFund, PersonProject } from "@/lib/person";
import { mpFixture, personFixture } from "@/lib/person/person.fixture";
import { FundsSection } from "./FundsSection";

afterEach(cleanup);

const amounts = (...paise: (number | null)[]): FundAmount[] =>
  (["allocated", "sanctioned", "released", "spent"] as const).map((kind, i) => ({
    kind,
    paise: paise[i] ?? null,
    awaiting: false,
    source: paise[i] ? `source-${kind}` : null,
  }));
const row = (name: string | RegExp, scope: HTMLElement = document.body) => within(scope).getByRole("row", { name }).textContent;

const fund = (id: string, year: number, name: string, allocated: number | null, sanctioned: number | null): PersonFund => ({
  id,
  year,
  fund: { id, group: "mla", name: { en: name } },
  allocatedPaise: allocated,
  sanctionedPaise: sanctioned,
  releasedPaise: null,
  amounts: amounts(allocated, sanctioned),
});
// Test records only; the live API has no MLA fund positions yet.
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

  it("shows the latest year's funds with allocated and sanctioned money", () => {
    render(<FundsSection lang="en" person={personFixture} funds={funds} projects={[]} />);
    expect(screen.getByRole("radio", { name: "2026-27" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("heading", { name: "MLA funds, 2026-27" })).toBeTruthy();
    const [adf, sdf] = screen.getAllByRole("table");
    expect(row(/^Allocated/, adf)).toContain("₹5 Cr");
    expect(row(/^Sanctioned/, adf)).toContain("₹4.2 Cr");
    expect(row(/^Allocated/, sdf)).toContain("₹75 L");
    expect(row(/^Sanctioned/, sdf)).toBe("SanctionedNot added yet");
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
    expect(screen.queryByRole("link", { name: /projects? from these funds/ })).toBeNull();
  });

  it("shows an MP's MPLADS with the MP heading and note, filled by the share released (14d)", () => {
    const mplads: PersonFund = {
      id: "mplads-26",
      year: 2026,
      fund: { id: "pap-scheme:in/mplads", group: "mp_fund", name: { en: "Members of Parliament Local Area Development Scheme" } },
      allocatedPaise: 5_00_00_000_00,
      sanctionedPaise: null,
      releasedPaise: 2_50_00_000_00,
      amounts: amounts(5_00_00_000_00, null, 2_50_00_000_00),
      asOf: "2026-12-12",
      isLatest: true,
    };
    const { container } = render(<FundsSection lang="en" person={mpFixture} funds={[mplads]} projects={[work("w", "mp_fund")]} />);
    expect(screen.getByRole("heading", { name: "MP fund" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "MPLADS" })).toBeTruthy();
    expect(screen.getByText("As of 12 Dec 2026")).toBeTruthy();
    expect(row(/^Allocated so far this term/)).toContain("₹5 Cr");
    expect(row(/^Released/)).toContain("₹2.5 Cr");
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
      amounts: amounts(paise),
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
    expect(row(/^Allocated so far this term/)).toContain("₹14.95 Cr");
    expect(screen.getByText("As of 12 Dec 2026")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Earlier statements" })).toBeTruthy();
    expect(screen.getByText("As of 4 Dec 2026: ₹14.7 Cr")).toBeTruthy();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(document.body.textContent).not.toMatch(/2026-27|a year's/);
  });

  it("puts all four amounts side by side, each with its own source and mark (#135)", () => {
    const all = amounts(400, 300, 200, 100).map((a) => ({ ...a, awaiting: a.kind === "spent" }));
    render(<FundsSection lang="en" person={personFixture} funds={[{ ...funds[0], asOf: "2026-12-12", amounts: all }]} projects={[]} />);
    expect(screen.getByText("As of 12 Dec 2026")).toBeTruthy();
    expect(screen.getAllByRole("row").map((r) => r.querySelector("th")?.textContent)).toEqual(["Allocated", "Sanctioned", "Released", "Spent"]);
    for (const kind of ["allocated", "sanctioned", "released", "spent"]) {
      expect(screen.getByRole("link", { name: `Source of the ${kind} amount` }).getAttribute("href")).toBe(`/source/source-${kind}`);
    }
    expect(row(/^Spent/)).toContain("Awaiting independent verification");
    expect(row(/^Released/)).not.toContain("Awaiting independent verification");
    // One year and one scheme: nothing to choose.
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("says why an amount is missing, in both languages (#135)", () => {
    const missing = { en: "Requested by RTI", ml: "വിവരാവകാശം വഴി ആവശ്യപ്പെട്ടു" };
    const { rerender } = render(<FundsSection lang="en" person={personFixture} funds={[funds[1]]} missing={missing} projects={[]} />);
    expect(row(/^Spent/)).toBe("SpentRequested by RTI");
    rerender(<FundsSection lang="ml" person={personFixture} funds={[funds[1]]} missing={missing} projects={[]} />);
    expect(row(/^ചെലവായത്/)).toContain(missing.ml);
    rerender(<FundsSection lang="en" person={personFixture} funds={null} missing={missing} projects={[]} />);
    expect(screen.getByText("The MLA funds for Kalamassery have not been added yet. Requested by RTI.")).toBeTruthy();
  });

  it("chooses one scheme, or all of them (#135)", async () => {
    const user = userEvent.setup();
    render(<FundsSection lang="en" person={personFixture} funds={funds} projects={[]} />);
    expect(screen.getAllByRole("table")).toHaveLength(2);
    await user.click(screen.getByRole("radio", { name: "Special development fund" }));
    expect(screen.getAllByRole("table")).toHaveLength(1);
    // 2025-26 has no such scheme: back to all of that year's.
    await user.click(screen.getByRole("radio", { name: "2025-26" }));
    expect(screen.getByRole("heading", { name: "Asset development fund" })).toBeTruthy();
  });

  it("chooses the year of an MP's statements, never adding them up (#135)", async () => {
    const user = userEvent.setup();
    const mp = (year: number, paise: number): PersonFund => ({
      ...fund(`mplads-${year}`, year, "MPLADS", paise, null),
      fund: { id: "pap-scheme:in/mplads", group: "mp_fund", name: { en: "MPLADS" } },
      asOf: `${year}-12-12`,
      isLatest: true,
    });
    render(<FundsSection lang="en" person={mpFixture} funds={[mp(2026, 500_00), mp(2027, 700_00)]} projects={[]} />);
    expect(row(/^Allocated/)).toContain("₹700");
    await user.click(screen.getByRole("radio", { name: "2026-27" }));
    expect(row(/^Allocated/)).toContain("₹500");
    expect(screen.getAllByRole("table")).toHaveLength(1);
  });

  it("leaves out an MLA fund statement that a newer one replaced (#135)", () => {
    render(<FundsSection lang="en" person={personFixture} funds={[funds[0], { ...funds[0], id: "old", isLatest: false }]} projects={[]} />);
    expect(screen.getAllByRole("table")).toHaveLength(1);
  });

  it("says an MP's funds are not added while the API has none", () => {
    render(<FundsSection lang="en" person={mpFixture} funds={null} projects={[]} />);
    expect(screen.getByText("The MP funds for Ernakulam have not been added yet.")).toBeTruthy();
  });
});
