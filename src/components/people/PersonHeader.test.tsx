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

  it("names an MP's office, since the day it started, with no end year", () => {
    render(<PersonHeader lang="en" person={mpFixture} />);
    expect(screen.getByRole("heading", { level: 1, name: "Hibi Eden" })).toBeTruthy();
    expect(screen.getByText("MP · Ernakulam")).toBeTruthy();
    expect(screen.getByText("Member of Parliament, Lok Sabha, Ernakulam")).toBeTruthy();
    expect(screen.getByText("Since 4 Jun 2024")).toBeTruthy();
    expect(screen.queryByText(/2029|Term/)).toBeNull();
    cleanup();
    render(<PersonHeader lang="ml" person={mpFixture} />);
    expect(screen.getByText("4 ജൂൺ 2024 മുതൽ")).toBeTruthy();
    expect(screen.queryByText(/2029|കാലാവധി/)).toBeNull();
  });

  it("says from which year when the start date is not known or is no date", () => {
    for (const start of [null, "", "not-a-date", "2024", "2024-13-45", "2024-02-31"]) {
      const person = { ...mpFixture, offices: [{ ...mpFixture.offices[0], start }] };
      render(<PersonHeader lang="en" person={person} />);
      expect(screen.getByText("From 2024")).toBeTruthy();
      cleanup();
      render(<PersonHeader lang="ml" person={person} />);
      expect(screen.getByText("2024 മുതൽ")).toBeTruthy();
      cleanup();
    }
  });

  it("keeps a council's term from the API, with or without a start date", () => {
    for (const person of [councillorFixture, headFixture]) {
      render(<PersonHeader lang="en" person={person} />);
      expect(screen.getByText("Term 2025 to 2030")).toBeTruthy();
      expect(screen.queryByText(/Since|From/)).toBeNull();
      cleanup();
      render(<PersonHeader lang="ml" person={person} />);
      expect(screen.getByText("കാലാവധി 2025 മുതൽ 2030 വരെ")).toBeTruthy();
      cleanup();
    }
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

  it("puts a Minister's office, with its own date, above the seat", () => {
    const { container, rerender } = render(<PersonHeader lang="en" person={ministerFixture} />);
    expect(screen.getAllByText(/Since/).map((e) => e.textContent)).toEqual(["Since 18 May 2026", "Since 5 May 2026"]);
    expect(screen.queryByRole("list")).toBeNull();
    const text = container.textContent ?? "";
    const title = "Minister for Fisheries, Harbour Engineering and Social Justice";
    expect(screen.getByText(title)).toBeTruthy();
    expect(text.indexOf(title)).toBeLessThan(text.indexOf("Since 18 May 2026"));
    expect(text.indexOf("MLA · Kalamassery")).toBeGreaterThan(text.indexOf("Since 18 May 2026"));
    const [mla, minister] = ministerFixture.offices;
    const withDepartments = (portfolio: typeof minister.portfolio) => ({ ...ministerFixture, offices: [mla, { ...minister, portfolio }] });
    rerender(<PersonHeader lang="ml" person={withDepartments(null)} />);
    expect(screen.getByText("മന്ത്രി · കേരളം")).toBeTruthy();
    // Departments with no Malayalam yet: the whole title as sent, not only "Minister".
    rerender(<PersonHeader lang="ml" person={ministerFixture} />);
    expect(screen.getByText(title)).toBeTruthy();
    expect(screen.queryByText("മന്ത്രി · കേരളം")).toBeNull();
    rerender(<PersonHeader lang="ml" person={withDepartments({ en: "Fisheries", ml: "ഫിഷറീസ്" })} />);
    expect(screen.getByText("മന്ത്രി · ഫിഷറീസ്")).toBeTruthy();
    rerender(<PersonHeader lang="en" person={withDepartments({ en: "Fisheries" })} />);
    expect(screen.getByText("Minister · Fisheries")).toBeTruthy();
  });

  it("puts the Chief Minister's office, with its own date, above the seat", () => {
    const [mla, minister] = ministerFixture.offices;
    const chief = { ...minister, level: "chief_minister", role: { en: "Chief Minister", ml: "മുഖ്യമന്ത്രി" }, portfolio: { en: "Finance, Law" } };
    const { container } = render(<PersonHeader lang="en" person={{ ...ministerFixture, offices: [mla, chief] }} />);
    const text = container.textContent ?? "";
    const order = ["Chief Minister · Keralam", "Since 18 May 2026", "MLA · Kalamassery", "Since 5 May 2026"].map((s) => text.indexOf(s));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(screen.getAllByText("Chief Minister · Keralam")).toHaveLength(1);
    expect(screen.queryByRole("list")).toBeNull();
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
    expect(screen.getByText("Minister · Keralam")).toBeTruthy();
    expect(screen.queryByText("Councillor · Ward 40")).toBeNull();
  });

  it("lists nothing more for a person with one office", () => {
    render(<PersonHeader lang="en" person={personFixture} />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getAllByText(/Since/)).toHaveLength(1);
  });

  it("links the one source of the start date for a person with one office (#59)", () => {
    const [office] = personFixture.offices;
    const party = { id: "abc123def456", title: { en: "Party record" } };
    const person = { ...personFixture, offices: [{ ...office, sources: [...office.sources, party] }] };
    for (const [lang, href] of [["en", "/source/0393c5e92b20"], ["ml", "/ml/source/0393c5e92b20"]] as const) {
      const { container } = render(<PersonHeader lang={lang} person={person} />);
      const links = [...container.querySelectorAll('a[href*="/source/"]')];
      expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([["Council of Ministers, Kerala (16th KLA)", href]]);
      cleanup();
    }
  });

  it("shows no source link when the start date has no source, or when a council's term is shown instead", () => {
    const [office] = personFixture.offices;
    for (const person of [
      { ...personFixture, offices: [{ ...office, startSourceId: null }] },
      { ...personFixture, offices: [{ ...office, start: null, startSourceId: null }] },
      councillorFixture,
    ]) {
      render(<PersonHeader lang="en" person={person} />);
      expect(screen.queryByText(/Source/)).toBeNull();
      cleanup();
    }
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
