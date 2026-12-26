// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { councillorFixture, headFixture, mpFixture, personFixture } from "@/lib/person/person.fixture";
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

  it("marks the name, term and party that await a check, and only those", () => {
    render(<PersonHeader lang="en" person={mpFixture} />);
    expect(screen.queryByText("Awaiting independent verification")).toBeNull();
    cleanup();
    render(<PersonHeader lang="en" person={{ ...mpFixture, awaiting: { name: true, party: false, term: true } }} />);
    expect(screen.getAllByText("Awaiting independent verification")).toHaveLength(2);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Awaiting independent verification");
  });
});
