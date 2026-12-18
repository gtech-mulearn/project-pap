// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { councillorFixture, headFixture, mpFixture, personFixture } from "@/lib/person/person.fixture";
import { InChargeLadder } from "./InChargeLadder";

afterEach(cleanup);

const person = personFixture;

describe("InChargeLadder", () => {
  it("climbs from the MP to this MLA to the local bodies", () => {
    render(<InChargeLadder lang="en" person={person} />);
    expect(screen.getByRole("link", { name: /Hibi Eden/ }).getAttribute("href")).toBe("/mp/hibi-eden");
    expect(screen.getByText("V.E Abdul Gafoor").closest("[aria-current]")?.getAttribute("aria-current")).toBe("page");
    // This MLA's own rung stays clickable: it links to this page.
    expect(screen.getByRole("link", { name: /V.E Abdul Gafoor/ }).getAttribute("href")).toBe("/mla/v-e-abdul-gafoor");
    expect(screen.getByRole("link", { name: /6 local bodies/ }).getAttribute("href")).toBe("/place/kalamassery");
  });

  it("leaves out a rung it has no record for", () => {
    render(<InChargeLadder lang="en" person={{ ...person, mp: null, localBodyCount: null }} />);
    // Only this MLA's own rung is left, and it still links to this page.
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/mla/v-e-abdul-gafoor"]);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("on an MP's page, climbs from this MP to the assembly seats in the Lok Sabha seat", () => {
    render(<InChargeLadder lang="en" person={mpFixture} />);
    expect(screen.getByText("Hibi Eden").closest("[aria-current]")?.getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: /Hibi Eden/ }).getAttribute("href")).toBe("/mp/hibi-eden");
    expect(screen.getByRole("link", { name: /7 MLAs/ }).getAttribute("href")).toBe("/place/ernakulam-lok-sabha");
    expect(screen.queryByText(/local bodies/)).toBeNull();
  });

  it("on a local body head's page, climbs from the MP and MLA to this head to the wards", () => {
    render(<InChargeLadder lang="en" person={headFixture} />);
    expect(screen.getByRole("link", { name: /Hibi Eden/ }).getAttribute("href")).toBe("/mp/hibi-eden");
    expect(screen.getByRole("link", { name: /V.E Abdul Gafoor/ }).getAttribute("href")).toBe("/mla/v-e-abdul-gafoor");
    expect(screen.getByText("Jamal Manakkadan").closest("[aria-current]")?.getAttribute("aria-current")).toBe("page");
    expect(screen.getByText("Municipality · Kalamassery")).toBeTruthy();
    expect(screen.getByRole("link", { name: /46 councillors/ }).getAttribute("href")).toBe("/place/kalamassery-municipality");
  });

  it("calls a panchayat's ward members members, and leaves out the MLA of a local body across several seats", () => {
    render(<InChargeLadder lang="ml" person={{ ...headFixture, level: "president", mla: null, wardCount: 15 }} />);
    expect(screen.getByRole("link", { name: /15 അംഗങ്ങൾ/ }).getAttribute("href")).toBe("/ml/place/kalamassery-municipality");
    expect(screen.queryByText("V.E Abdul Gafoor")).toBeNull();
    // A name that does not end in its kind ("Kalamassery Municipality" for a panchayat) is shown whole.
    expect(screen.getByText("Kalamassery Municipality")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("on a ward councillor's page, climbs through the head of the local body to them", () => {
    render(<InChargeLadder lang="en" person={councillorFixture} />);
    expect(screen.getByRole("link", { name: /Jamal Manakkadan/ }).getAttribute("href")).toBe("/chairperson/jamal-manakkadan");
    expect(screen.getByText("Municipality · Kalamassery")).toBeTruthy();
    expect(screen.getByText("Ansar Thoreth").closest("[aria-current]")?.getAttribute("aria-current")).toBe("page");
    expect(screen.getByText("Ward 12")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
  });
});
