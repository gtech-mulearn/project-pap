// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { councillorFixture, headFixture, ministerFixture, mpFixture, personFixture } from "@/lib/person/person.fixture";
import type { Office } from "@/lib/api/types";
import { currentOffices } from "@/lib/person/person";
import { PersonHeader } from "./PersonHeader";

afterEach(cleanup);

describe("PersonHeader", () => {
  it("names an MLA's office", () => {
    render(<PersonHeader lang="en" person={personFixture} />);
    expect(screen.getByText("MLA · Kalamassery")).toBeTruthy();
    expect(screen.getByText("Member of the Legislative Assembly, Kalamassery")).toBeTruthy();
  });

  it("names an MP's office, with the Lok Sabha term", () => {
    render(<PersonHeader lang="en" person={mpFixture} />);
    expect(screen.getByRole("heading", { level: 1, name: "Hibi Eden" })).toBeTruthy();
    expect(screen.getByText("MP · Ernakulam")).toBeTruthy();
    expect(screen.getByText("Member of Parliament, Lok Sabha, Ernakulam")).toBeTruthy();
    expect(screen.getByText("Term 2024 to 2029")).toBeTruthy();
  });

  it("names a local body head's office, with their own ward when known", () => {
    render(<PersonHeader lang="en" person={headFixture} />);
    expect(screen.getByText("Chairperson · Kalamassery Municipality")).toBeTruthy();
    expect(screen.getByText("Councillor, Ward 40 · elected chairperson by the council")).toBeTruthy();
    cleanup();
    render(<PersonHeader lang="en" person={{ ...headFixture, level: "mayor", ward: null }} />);
    expect(screen.getByText("Councillor, elected mayor by the corporation council")).toBeTruthy();
    cleanup();
    const kunnukara = { name: { en: "Kunnukara Grama Panchayat", ml: "കുന്നുകര ഗ്രാമപഞ്ചായത്ത്" }, slug: "kunnukara" };
    render(<PersonHeader lang="ml" person={{ ...headFixture, level: "president", seat: kunnukara }} />);
    expect(screen.getByText("ഗ്രാമപഞ്ചായത്ത് · കുന്നുകര")).toBeTruthy();
    expect(screen.getByText("പ്രസിഡന്റ്, കുന്നുകര ഗ്രാമപഞ്ചായത്ത്")).toBeTruthy();
  });

  it("names a ward councillor's office by their ward", () => {
    render(<PersonHeader lang="ml" person={councillorFixture} />);
    expect(screen.getByText("കൗൺസിലർ · വാർഡ് 12")).toBeTruthy();
    expect(screen.getByText("വാർഡ് 12, Kalamassery Municipality")).toBeTruthy();
  });

  it("lists every current office with its own dates, the page's own first", () => {
    const { container, rerender } = render(<PersonHeader lang="en" person={ministerFixture} />);
    expect(screen.getByText("Term 2026 to 2031")).toBeTruthy();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "Minister · KeralamSince 18 May 2026Source: Council of Ministers, Kerala (16th KLA)",
    ]);
    const text = container.textContent ?? "";
    expect(text.indexOf("MLA · Kalamassery")).toBeLessThan(text.indexOf("Minister · Keralam"));
    rerender(<PersonHeader lang="ml" person={ministerFixture} />);
    expect(screen.getByText("മന്ത്രി · കേരളം")).toBeTruthy();
  });

  it("links the source of each office when there are several", () => {
    const [mla, minister] = ministerFixture.offices;
    const offices = [mla, { ...minister, sources: [{ id: "abc123def456", title: null }] }];
    render(<PersonHeader lang="en" person={{ ...ministerFixture, offices }} />);
    expect(screen.getByRole("link", { name: "Council of Ministers, Kerala (16th KLA)" }).getAttribute("href")).toBe("/source/0393c5e92b20");
    // A record without a title never shows its raw code.
    expect(screen.getByRole("link", { name: "Title not added yet" }).getAttribute("href")).toBe("/source/abc123def456");
    expect(screen.queryByText(/abc123def456/)).toBeNull();
  });

  it("does not list a chairperson's own ward office again, but keeps any other office", () => {
    const office = (level: string, role: string, name: string | null, number: number | null, type: string) =>
      ({ level, role, place: { id: `place:${role}`, name: name && { en: name }, number, type }, party: null, portfolio: null, start_on: null, end_on: null, is_current: true, term: "2025-2030" }) as Office;
    const chair = office("local_body_head", "chairperson", "Kalamassery Municipality", null, "local_body");
    const ward = office("ward_member", "councillor", null, 40, "ward");
    const { rerender } = render(<PersonHeader lang="en" person={{ ...headFixture, offices: currentOffices({ offices: [ward, chair] }, chair) }} />);
    expect(screen.getByText("Councillor, Ward 40 · elected chairperson by the council")).toBeTruthy();
    expect(screen.queryByText("Councillor · Ward 40")).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
    const minister = office("minister", "minister", "Keralam", null, "state");
    rerender(<PersonHeader lang="en" person={{ ...headFixture, offices: currentOffices({ offices: [ward, chair, minister] }, chair) }} />);
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Minister · KeralamTerm 2025 to 2030"]);
  });

  it("lists nothing more for a person with one office", () => {
    render(<PersonHeader lang="en" person={personFixture} />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.queryByText(/Since/)).toBeNull();
    expect(screen.queryByText(/Source/)).toBeNull();
  });

  it("marks the name, term and party that await a check, and only those", () => {
    render(<PersonHeader lang="en" person={mpFixture} />);
    expect(screen.queryByText("Awaiting independent verification")).toBeNull();
    cleanup();
    render(<PersonHeader lang="en" person={{ ...mpFixture, awaiting: { name: true, party: false, term: true } }} />);
    expect(screen.getAllByText("Awaiting independent verification")).toHaveLength(2);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Awaiting independent verification");
  });
});
