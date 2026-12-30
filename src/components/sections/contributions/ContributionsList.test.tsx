// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ContributionRow, ContributionsPage } from "@/lib/contributions";

const fetchMoreContributions = vi.hoisted(() => vi.fn());
vi.mock("@/lib/contributions/actions", () => ({ fetchMoreContributions }));
const { ContributionsList } = await import("./ContributionsList");

afterEach(cleanup);

const row = (key: string, record: ContributionRow["record"]): ContributionRow => ({
  key,
  action: { en: "Corrected", ml: "തിരുത്തിയത്" },
  kind: { en: "Person", ml: "വ്യക്തി" },
  field: { en: "Name", ml: "പേര്" },
  on: "2026-12-28",
  recordId: `pap-x:${key}`,
  record,
});
const page = (rows: ContributionRow[], next: string | null = null): ContributionsPage => ({ action: "", rows, total: null, next });

describe("ContributionsList (#139)", () => {
  it("shows the action, the day, the field and a link to the record, in Malayalam too", () => {
    const rows = [row("a", { name: { en: "Hibi Eden", ml: "ഹൈബി ഈഡൻ" }, href: "/candidate/p" })];
    render(<ContributionsList lang="en" page={page(rows)} />);
    expect(screen.getByRole("listitem").textContent).toBe("Corrected · Person · 28 Dec 2026Hibi Eden · Name");
    cleanup();
    render(<ContributionsList lang="ml" page={page(rows)} />);
    expect(screen.getByRole("link", { name: "ഹൈബി ഈഡൻ" }).getAttribute("href")).toBe("/ml/candidate/p");
    expect(screen.getByText("തിരുത്തിയത്")).toBeTruthy();
  });

  it("shows a record without a page by its ID, with no link", () => {
    render(<ContributionsList lang="en" page={page([row("a", null)])} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("pap-x:a")).toBeTruthy();
  });

  it("says so when the list is empty", () => {
    render(<ContributionsList lang="en" page={page([])} />);
    expect(screen.getByText("Nothing is listed here yet.")).toBeTruthy();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("adds the next page, and keeps the rows and says so when it cannot be loaded", async () => {
    render(<ContributionsList lang="en" page={page([row("a", null)], "after-a")} />);
    fetchMoreContributions.mockRejectedValueOnce(new Error("network"));
    fireEvent.click(screen.getByRole("button", { name: "Show more" }));
    expect((await screen.findByRole("alert")).textContent).toBe("More could not be loaded. Please try again.");
    expect(screen.getAllByRole("listitem")).toHaveLength(1);

    fetchMoreContributions.mockResolvedValueOnce({ rows: [row("b", null)], next: null });
    fireEvent.click(await screen.findByRole("button", { name: "Show more" }));
    expect(await screen.findByText("pap-x:b")).toBeTruthy();
    expect(fetchMoreContributions).toHaveBeenLastCalledWith("", "after-a");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
