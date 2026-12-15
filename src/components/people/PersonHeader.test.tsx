// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { mpFixture, personFixture } from "@/lib/person/person.fixture";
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
});
