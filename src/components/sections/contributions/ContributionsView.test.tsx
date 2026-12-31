// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ContributionRow, ContributionsPage } from "@/lib/contributions";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/components/sections/places", () => ({ PlaceFootnote: () => null })); // it reads the reader's session
vi.mock("@/lib/api/services", () => ({}));
const { ContributionsView } = await import("./ContributionsView");

afterEach(cleanup);

const row = (key: string, record: ContributionRow["record"]): ContributionRow => ({
  key,
  action: { en: "Checked", ml: "പരിശോധിച്ചത്" },
  kind: { en: "Asset in an affidavit", ml: "സത്യവാങ്മൂലത്തിലെ സ്വത്ത്" },
  field: { en: "Amount", ml: "തുക" },
  on: "2026-12-28",
  recordId: `pap-x:${key}`,
  record,
});
const page = (rows: ContributionRow[], more: Partial<ContributionsPage> = {}): ContributionsPage => ({
  filters: { action: "", after: "" },
  rows,
  total: null,
  next: null,
  lost: false,
  ...more,
});
const link = (name: string) => screen.queryByRole("link", { name })?.getAttribute("href");

describe("ContributionsView (#139)", () => {
  it("says what the record is before a person's name, so they do not look like the one who did it", () => {
    const rows = [row("a", { name: { en: "Hibi Eden", ml: "ഹൈബി ഈഡൻ" }, href: "/candidate/p" })];
    render(<ContributionsView lang="en" page={page(rows)} />);
    expect(screen.getByRole("heading", { level: 3 }).textContent).toBe("Asset in an affidavit: Hibi Eden · Amount");
    expect(screen.getByText("Checked", { selector: "b" }).parentElement?.textContent).toBe("Checked · 28 Dec 2026");
    cleanup();
    render(<ContributionsView lang="ml" page={page(rows)} />);
    expect(screen.getByRole("heading", { level: 3 }).textContent).toBe("സത്യവാങ്മൂലത്തിലെ സ്വത്ത്: ഹൈബി ഈഡൻ · തുക");
    expect(link("ഹൈബി ഈഡൻ")).toBe("/ml/candidate/p");
  });

  it("shows a record without a page by its ID, with no link", () => {
    render(<ContributionsView lang="en" page={page([row("a", null)])} />);
    expect(screen.getByRole("heading", { level: 3 }).textContent).toBe("Asset in an affidavit · Amount");
    expect(screen.getByText("pap-x:a")).toBeTruthy();
  });

  it("says so when the list is empty", () => {
    render(<ContributionsView lang="en" page={page([])} />);
    expect(screen.getByText("Nothing is listed here yet.")).toBeTruthy();
    expect(screen.queryByRole("navigation", { name: "Pages of the list" })).toBeNull();
  });

  it("links the next page and the newest one, and keeps the filter", () => {
    render(<ContributionsView lang="ml" page={page([row("a", null)], { filters: { action: "corrected", after: "c-20" }, next: "c-40" })} />);
    expect(link("അടുത്തത് ›")).toBe("/ml/contributors?action=corrected&after=c-40");
    expect(link("‹ ഏറ്റവും പുതിയതിലേക്ക്")).toBe("/ml/contributors?action=corrected");
  });

  it("says when the address's place is not in the list, with the way back", () => {
    render(<ContributionsView lang="en" page={page([], { filters: { action: "", after: "x" }, lost: true })} />);
    expect(screen.getByRole("alert").textContent).toBe("This place in the list was not found. Go back to the newest.");
    expect(screen.queryByText("Nothing is listed here yet.")).toBeNull();
    expect(link("‹ Back to the newest")).toBe("/contributors");
  });
});
