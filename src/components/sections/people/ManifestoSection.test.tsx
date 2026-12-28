// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import type { PersonPromise } from "@/lib/person";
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
// Test records only; the live API has none yet.
const promises = [
  promise("a", "completed", 2026, "PWD completion certificate, Aug 2026"),
  promise("b", "in_progress", 2026),
  promise("c", "stalled", 2026),
  promise("d", "completed", 2021),
];

describe("ManifestoSection", () => {
  it("says the promises are not added while the API has none", () => {
    render(<ManifestoSection lang="en" person={personFixture} promises={[]} />);
    expect(screen.getByText("The manifesto and its promises have not been added yet.")).toBeTruthy();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("shows the current term first, with its summary and evidence", () => {
    render(<ManifestoSection lang="en" person={person} promises={promises} />);
    expect(screen.getByRole("radio", { name: "2026 · current" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("heading", { name: "3 promises, 1 completed" })).toBeTruthy();
    expect(screen.getByText("Evidence: PWD completion certificate, Aug 2026")).toBeTruthy();
    expect(screen.getAllByText("No official record yet")).toHaveLength(2);
  });

  it("filters by a status and back to all", async () => {
    const user = userEvent.setup();
    render(<ManifestoSection lang="en" person={person} promises={promises} />);
    await user.click(screen.getByRole("radio", { name: "Stalled 1" }));
    const list = screen.getAllByRole("list").at(-1)!;
    expect(within(list).getAllByRole("listitem")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "All 3 ›" }));
    expect(within(screen.getAllByRole("list").at(-1)!).getAllByRole("listitem")).toHaveLength(3);
  });

  it("switches to a past term", async () => {
    const user = userEvent.setup();
    render(<ManifestoSection lang="en" person={person} promises={promises} />);
    await user.click(screen.getByRole("radio", { name: "2021 · past" }));
    expect(screen.getByRole("heading", { name: "1 promise, 1 completed" })).toBeTruthy();
  });

  it("names the seat in an MP's summary and perches the appam on the bar (14b)", () => {
    const { container } = render(
      <ManifestoSection lang="en" person={{ ...mpFixture, promisesAdded: true }} promises={promises} />,
    );
    expect(screen.getByRole("heading", { name: "3 promises for Ernakulam" })).toBeTruthy();
    expect(container.querySelector('img[src="/art/glyphs/appam.svg"]')).toBeTruthy();
    expect(container.querySelector('img[src="/art/glyphs/sadya.svg"]')).toBeNull();
  });

  it("uses the appam in an MP's not-added card too", () => {
    const { container } = render(<ManifestoSection lang="en" person={mpFixture} promises={[]} />);
    expect(container.querySelector('img[src="/art/glyphs/appam.svg"]')).toBeTruthy();
  });

  it("keeps the MLA's sadya and completed count", () => {
    const { container } = render(<ManifestoSection lang="en" person={person} promises={promises} />);
    expect(container.querySelector('img[src="/art/glyphs/sadya.svg"]')).toBeTruthy();
  });

  it("says whose manifesto a front's promises are, in both languages (#38)", () => {
    const udf = { ...promise("u", "no_record", 2026), front: { en: "UDF" } };
    const { rerender } = render(<ManifestoSection lang="en" person={person} promises={[udf]} />);
    expect(screen.getByText("Stood on the UDF manifesto")).toBeTruthy();
    rerender(<ManifestoSection lang="ml" person={person} promises={[udf]} />);
    expect(screen.getByText("UDF പ്രകടനപത്രികയുമായാണ് മത്സരിച്ചത്")).toBeTruthy();
  });

  it("names the party for a party's manifesto, once when the whole term is from it", () => {
    const inc = (id: string) => ({ ...promise(id, "no_record", 2026), front: { en: "INC" } });
    render(<ManifestoSection lang="en" person={person} promises={[inc("i"), inc("j")]} />);
    expect(screen.getAllByText("Stood on the INC manifesto")).toHaveLength(1);
  });

  it("adds no line for the person's own manifesto", () => {
    render(<ManifestoSection lang="en" person={person} promises={promises} />);
    expect(screen.queryByText(/Stood on the/)).toBeNull();
  });

  it("labels each promise of a mixed year by its own manifesto", () => {
    const mixed = [
      promise("own", "no_record", 2026),
      { ...promise("inc", "no_record", 2026), front: { en: "INC" } },
      { ...promise("udf", "no_record", 2026), front: { en: "UDF" } },
    ];
    render(<ManifestoSection lang="en" person={person} promises={mixed} />);
    const row = (id: string) => within(screen.getByText(`Promise ${id}`).closest("li")!);
    expect(row("own").queryByText(/Stood on the/)).toBeNull();
    expect(row("inc").getByText("Stood on the INC manifesto")).toBeTruthy();
    expect(row("udf").getByText("Stood on the UDF manifesto")).toBeTruthy();
    expect(screen.getAllByText(/Stood on the/)).toHaveLength(2);
  });
});
