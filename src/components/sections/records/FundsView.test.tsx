// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FundBar, LiveFunds } from "@/lib/api";

vi.mock("./RecordShell", () => ({ RecordShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }));
const { FundsView } = await import("./FundsView");

afterEach(cleanup);

const bar = (schemeId: string): FundBar => ({
  id: `${schemeId}@2026`,
  schemeId,
  fund: { en: schemeId, ml: schemeId },
  paise: 400_00,
  verb: { en: "allocated", ml: "" },
  awaitingVerification: false,
  asOf: "2026-12-12",
  amounts: [
    { kind: "allocated", paise: 400_00, awaiting: false, source: "aaaaaaaaaaaa" },
    { kind: "sanctioned", paise: null, awaiting: false, source: null },
    { kind: "released", paise: null, awaiting: false, source: null },
    { kind: "spent", paise: null, awaiting: false, source: null },
  ],
});
const funds = (years: LiveFunds["years"], missing: LiveFunds["missing"] = { funds: null, loans: null }): LiveFunds => ({
  place: { slug: "kochi-corporation", name: { en: "Kochi", ml: "കൊച്ചി" }, parent: null, chain: [] } as unknown as LiveFunds["place"],
  kind: "corporation",
  years,
  debt: null,
  missing,
  sources: [],
});
const rti = { en: "Requested by RTI", ml: "വിവരാവകാശം വഴി ആവശ്യപ്പെട്ടു" };

describe("FundsView: four amounts, year and scheme (#135)", () => {
  it("shows a table per fund, with the reason for each missing amount and for the loans", () => {
    render(<FundsView lang="en" year={undefined} scheme={undefined} funds={funds([{ key: "2026-27", bars: [bar("plan")] }], { funds: rti, loans: rti })} />);
    expect(screen.getByRole("heading", { name: "Funds, 2026-27" })).toBeTruthy(); // not "received": it may be allocated or spent
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("row").map((r) => r.textContent)).toEqual([
      "Allocated₹400Source",
      "SanctionedRequested by RTI",
      "ReleasedRequested by RTI",
      "SpentRequested by RTI",
    ]);
    expect(screen.getByText("As of 12 Dec 2026")).toBeTruthy();
    expect(screen.getByText("Requested by RTI", { selector: "p" })).toBeTruthy(); // the loans
    expect(screen.queryByRole("navigation")).toBeNull(); // one year, one scheme
  });

  it("keeps the year and the scheme in each other's links, and shows only the chosen scheme", () => {
    const years = [
      { key: "2025-26", bars: [bar("plan")] },
      { key: "2026-27", bars: [bar("plan"), bar("pap-scheme:kl/road")] },
    ];
    const { rerender } = render(<FundsView lang="ml" year="2026-27" scheme="pap-scheme:kl/road" funds={funds(years)} />);
    expect(screen.getAllByRole("table")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "2025-26" }).getAttribute("href")).toBe(
      "/ml/places/kochi-corporation/funds?year=2025-26&scheme=pap-scheme%3Akl%2Froad",
    );
    expect(screen.getByRole("link", { name: "plan" }).getAttribute("href")).toBe("/ml/places/kochi-corporation/funds?year=2026-27&scheme=plan");
    // An unknown scheme shows them all.
    rerender(<FundsView lang="ml" year="2026-27" scheme="nope" funds={funds(years)} />);
    expect(screen.getAllByRole("table")).toHaveLength(2);
  });

  it("adds the reasons to the empty page", () => {
    render(<FundsView lang="en" year={undefined} scheme={undefined} funds={funds([], { funds: rti, loans: null })} />);
    expect(screen.getByText(/Funds: Requested by RTI\./)).toBeTruthy();
  });
});
