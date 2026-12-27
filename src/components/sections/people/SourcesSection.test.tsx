// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { PersonSource } from "@/lib/person";
import { personFixture } from "@/lib/person/person.fixture";
import { SourcesSection } from "./SourcesSection";

afterEach(cleanup);

// Shaped like the live records for this MLA (GET /records/{hash12}).
const sources: PersonSource[] = [
  {
    id: "1ecd2e7efb23",
    type: "form_20",
    title: { en: "Form 20, AC 77 Kalamassery, Assembly 2026" },
    issuedBy: { en: "Chief Electoral Officer, Kerala" },
    officialReference: "Ref 1777955830",
  },
  { id: "6a73424b8abc", type: "something_new", title: null, issuedBy: null, officialReference: null },
];

describe("SourcesSection", () => {
  it("says no sources are added when there are none", () => {
    render(<SourcesSection lang="en" person={personFixture} sources={[]} />);
    expect(screen.getByText(/No official sources have been added for .+ yet\./)).toBeTruthy();
  });

  it("shows each record as a card that opens its source page", () => {
    render(<SourcesSection lang="en" person={personFixture} sources={sources} />);
    expect(screen.getByRole("heading", { name: "Official sources · 2" })).toBeTruthy();
    const card = screen.getByRole("link", { name: /Form 20, AC 77 Kalamassery/ });
    expect(card.getAttribute("href")).toBe("/source/1ecd2e7efb23");
    expect(card.textContent).toContain("Form 20 (booth-wise result)");
    expect(card.textContent).toContain("Chief Electoral Officer, Kerala");
    expect(card.textContent).toContain("Ref 1777955830");
    expect(card.textContent).toContain("View ›");
  });

  it("opens the Malayalam source page on a Malayalam page (#65)", () => {
    render(<SourcesSection lang="ml" person={personFixture} sources={sources} />);
    const hrefs = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(["/ml/source/1ecd2e7efb23", "/ml/source/6a73424b8abc"]);
  });

  it("leaves out an unknown type and empty fields instead of showing a slug or a blank", () => {
    render(<SourcesSection lang="en" person={personFixture} sources={sources} />);
    const card = screen.getByRole("link", { name: /Title not added yet/ });
    expect(card.textContent).toBe("Title not added yet" + "View ›");
  });
});
