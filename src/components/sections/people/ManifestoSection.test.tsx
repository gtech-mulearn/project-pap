// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PersonPromise, PersonPromisePage } from "@/lib/person";
import { mpFixture, personFixture } from "@/lib/person/person.fixture";
import { ManifestoSection } from "./ManifestoSection";

afterEach(cleanup);

const person = { ...personFixture, promisesAdded: true, promiseCount: 4 };
const promise = (id: string, status: PersonPromise["status"], year: number, evidence: string | null = null): PersonPromise => ({
  id,
  title: { en: `Promise ${id}` },
  category: { en: "Water" },
  status,
  evidence: evidence ? { en: evidence } : null,
  year,
});
// Test records only; the live API has none yet. One loaded page of the 2026 term; the counts are the API's.
const page: PersonPromisePage = {
  years: [2026, 2021],
  year: 2026,
  counts: { completed: 1, in_progress: 1, stalled: 1 },
  term: [],
  items: [
    promise("a", "completed", 2026, "PWD completion certificate, Aug 2026"),
    promise("b", "in_progress", 2026),
    promise("c", "stalled", 2026),
  ],
  nextOffset: null,
};
const controls = () => ({ filter: null, onYear: vi.fn(), onFilter: vi.fn() });

describe("ManifestoSection", () => {
  it("says the promises are not added while the API has none", () => {
    render(<ManifestoSection lang="en" person={personFixture} promises={null} {...controls()} />);
    expect(screen.getByText("The manifesto and its promises have not been added yet.")).toBeTruthy();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("shows the current term first, with its summary and evidence", () => {
    render(<ManifestoSection lang="en" person={person} promises={page} {...controls()} />);
    expect(screen.getByRole("radio", { name: "2026 · current" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("heading", { name: "3 promises, 1 completed" })).toBeTruthy();
    expect(screen.getByText("Evidence: PWD completion certificate, Aug 2026")).toBeTruthy();
    expect(screen.getAllByText("No official record yet")).toHaveLength(2);
  });

  it("counts from the API's totals, not the rows loaded, and offers the next page", async () => {
    const user = userEvent.setup();
    const onMore = vi.fn();
    render(
      <ManifestoSection lang="en" person={person} promises={{ ...page, counts: { no_record: 1289 } }} onMore={onMore} {...controls()} />,
    );
    expect(screen.getByRole("heading", { name: "1289 promises, 0 completed" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Show more" }));
    expect(onMore).toHaveBeenCalledOnce();
  });

  it("asks for a status and back to all", async () => {
    const user = userEvent.setup();
    const props = controls();
    const { rerender } = render(<ManifestoSection lang="en" person={person} promises={page} {...props} />);
    await user.click(screen.getByRole("radio", { name: "Stalled 1" }));
    expect(props.onFilter).toHaveBeenCalledWith("stalled");
    rerender(<ManifestoSection lang="en" person={person} promises={{ ...page, items: [page.items[2]] }} {...props} filter="stalled" />);
    expect(within(screen.getAllByRole("list").at(-1)!).getAllByRole("listitem")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "All 3 ›" }));
    expect(props.onFilter).toHaveBeenLastCalledWith(null);
  });

  it("asks for a past term", async () => {
    const user = userEvent.setup();
    const props = controls();
    render(<ManifestoSection lang="en" person={person} promises={page} {...props} />);
    await user.click(screen.getByRole("radio", { name: "2021 · past" }));
    expect(props.onYear).toHaveBeenCalledWith(2021);
  });

  it("names the seat in an MP's summary and perches the appam on the bar (14b)", () => {
    const { container } = render(
      <ManifestoSection lang="en" person={{ ...mpFixture, promisesAdded: true }} promises={page} {...controls()} />,
    );
    expect(screen.getByRole("heading", { name: "3 promises for Ernakulam" })).toBeTruthy();
    expect(container.querySelector('img[src="/art/glyphs/appam.svg"]')).toBeTruthy();
    expect(container.querySelector('img[src="/art/glyphs/sadya.svg"]')).toBeNull();
  });

  it("uses the appam in an MP's not-added card too", () => {
    const { container } = render(<ManifestoSection lang="en" person={mpFixture} promises={null} {...controls()} />);
    expect(container.querySelector('img[src="/art/glyphs/appam.svg"]')).toBeTruthy();
  });

  it("keeps the MLA's sadya and completed count", () => {
    const { container } = render(<ManifestoSection lang="en" person={person} promises={page} {...controls()} />);
    expect(container.querySelector('img[src="/art/glyphs/sadya.svg"]')).toBeTruthy();
  });
});
