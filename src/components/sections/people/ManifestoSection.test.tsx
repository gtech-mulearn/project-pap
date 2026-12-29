// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PersonPromise, PersonPromisePage } from "@/lib/person";
import { NO_FILTERS } from "@/lib/person/promise-filters";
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
  topics: [],
  place: null,
  counts: { completed: 1, in_progress: 1, stalled: 1 },
  term: [],
  items: [
    promise("a", "completed", 2026, "PWD completion certificate, Aug 2026"),
    promise("b", "in_progress", 2026),
    promise("c", "stalled", 2026),
  ],
  nextOffset: null,
};
const controls = () => ({ filters: NO_FILTERS, onFilters: vi.fn() });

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
    expect(props.onFilters).toHaveBeenCalledWith({ status: "stalled" });
    rerender(<ManifestoSection lang="en" person={person} promises={{ ...page, items: [page.items[2]] }} {...props} filters={{ ...NO_FILTERS, status: "stalled" }} />);
    expect(within(screen.getAllByRole("list").at(-1)!).getAllByRole("listitem")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "All 3 ›" }));
    expect(props.onFilters).toHaveBeenLastCalledWith({ status: null });
  });

  it("asks for a past term", async () => {
    const user = userEvent.setup();
    const props = controls();
    render(<ManifestoSection lang="en" person={person} promises={page} {...props} />);
    await user.click(screen.getByRole("radio", { name: "2021 · past" }));
    expect(props.onFilters).toHaveBeenCalledWith({ year: 2021, topic: null, place: null, status: null });
  });

  const health = { code: "health", label: { en: "Health", ml: "ആരോഗ്യം" } };

  it("asks for a topic, and names topics in the reader's language (#133)", async () => {
    const user = userEvent.setup();
    const props = controls();
    const { rerender } = render(<ManifestoSection lang="en" person={person} promises={{ ...page, topics: [health] }} {...props} />);
    await user.selectOptions(screen.getByRole("combobox", { name: "Topic" }), "Health");
    expect(props.onFilters).toHaveBeenCalledWith({ topic: "health" });
    rerender(<ManifestoSection lang="ml" person={person} promises={{ ...page, topics: [health] }} {...props} />);
    expect(screen.getByRole("option", { name: "ആരോഗ്യം" })).toBeTruthy();
  });

  it("offers the seat only when promises name it (#133)", async () => {
    const user = userEvent.setup();
    const props = controls();
    const { rerender } = render(<ManifestoSection lang="en" person={person} promises={{ ...page, topics: [health] }} {...props} />);
    expect(screen.queryByRole("combobox", { name: "Place" })).toBeNull();
    const place = { code: "ac-78", name: { en: "Paravur" } };
    rerender(<ManifestoSection lang="en" person={person} promises={{ ...page, place }} {...props} />);
    await user.selectOptions(screen.getByRole("combobox", { name: "Place" }), "Paravur");
    expect(props.onFilters).toHaveBeenCalledWith({ place: "ac-78" });
  });

  it.each([
    ["topic", { ...NO_FILTERS, topic: "roads" }, {}],
    ["status", { ...NO_FILTERS, status: "dropped" as const }, page.counts],
  ])("says no records match a %s without promises, not that none were added (#133)", async (_name, filters, counts) => {
    const user = userEvent.setup();
    const props = controls();
    render(<ManifestoSection lang="en" person={person} promises={{ ...page, topics: [health], counts, items: [] }} {...props} filters={filters} />);
    expect(screen.getByRole("status").textContent).toContain("No records match these filters.");
    expect(screen.queryByText(/not been added yet/)).toBeNull();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(props.onFilters).toHaveBeenCalledWith({ topic: null, place: null, status: null });
    expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "Topic" }));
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

  /** One loaded page of a 2026 term: each manifesto of the term as [front, its promises on this page]. */
  const termOf = (...parts: [string | null, string[]][]): PersonPromisePage => ({
    ...page,
    counts: { no_record: parts.reduce((sum, [, ids]) => sum + Math.max(ids.length, 1), 0) },
    term: parts.map(([front, ids], i) => ({
      id: `pap-manifesto:${i}`,
      year: 2026,
      counts: { no_record: Math.max(ids.length, 1) },
      front: front ? { en: front } : null,
    })),
    items: parts.flatMap(([front, ids]) =>
      ids.map((id) => ({ ...promise(id, "no_record", 2026), ...(front && { front: { en: front } }) })),
    ),
  });

  it("says whose manifesto a front's promises are, in both languages (#38)", () => {
    const udf = termOf(["UDF", ["u"]]);
    const { rerender } = render(<ManifestoSection lang="en" person={person} promises={udf} {...controls()} />);
    expect(screen.getByText("Stood on the UDF manifesto")).toBeTruthy();
    rerender(<ManifestoSection lang="ml" person={person} promises={udf} {...controls()} />);
    expect(screen.getByText("UDF പ്രകടനപത്രികയുമായാണ് മത്സരിച്ചത്")).toBeTruthy();
  });

  it("names the party for a party's manifesto, once when the whole term is from it", () => {
    render(<ManifestoSection lang="en" person={person} promises={termOf(["INC", ["i", "j"]])} {...controls()} />);
    expect(screen.getAllByText("Stood on the INC manifesto")).toHaveLength(1);
  });

  it("adds no line for the person's own manifesto", () => {
    render(<ManifestoSection lang="en" person={person} promises={termOf([null, ["a", "b"]])} {...controls()} />);
    expect(screen.queryByText(/Stood on the/)).toBeNull();
  });

  it("labels each promise of a mixed year by its own manifesto", () => {
    const mixed = termOf([null, ["own"]], ["INC", ["inc"]], ["UDF", ["udf"]]);
    render(<ManifestoSection lang="en" person={person} promises={mixed} {...controls()} />);
    const row = (id: string) => within(screen.getByText(`Promise ${id}`).closest("li")!);
    expect(row("own").queryByText(/Stood on the/)).toBeNull();
    expect(row("inc").getByText("Stood on the INC manifesto")).toBeTruthy();
    expect(row("udf").getByText("Stood on the UDF manifesto")).toBeTruthy();
    expect(screen.getAllByText(/Stood on the/)).toHaveLength(2);
  });

  it("knows a mixed year before its other manifesto's promises are loaded", () => {
    render(<ManifestoSection lang="en" person={person} promises={termOf(["INC", ["i", "j"]], [null, []])} {...controls()} />);
    expect(screen.getAllByText("Stood on the INC manifesto")).toHaveLength(2);
  });
});
