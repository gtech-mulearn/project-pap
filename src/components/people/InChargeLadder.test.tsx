// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { mpFixture, personFixture } from "@/lib/person/person.fixture";
import { InChargeLadder } from "./InChargeLadder";

afterEach(cleanup);

const person = personFixture;

describe("InChargeLadder", () => {
  it("climbs from the MP to this MLA to the local bodies", () => {
    render(<InChargeLadder lang="en" person={person} />);
    expect(screen.getByRole("link", { name: /Hibi Eden/ }).getAttribute("href")).toBe("/candidate/hibi-eden");
    expect(screen.getByText("V.E Abdul Gafoor").closest("[aria-current]")?.getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: /6 local bodies/ }).getAttribute("href")).toBe("/places/kalamassery");
  });

  it("leaves out a rung it has no record for", () => {
    render(<InChargeLadder lang="en" person={{ ...person, mp: null, localBodyCount: null }} />);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("on an MP's page, climbs from this MP to the assembly seats in the Lok Sabha seat", () => {
    render(<InChargeLadder lang="en" person={mpFixture} />);
    expect(screen.getByText("Hibi Eden").closest("[aria-current]")?.getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: /7 MLAs/ }).getAttribute("href")).toBe("/places/ernakulam-lok-sabha");
    expect(screen.queryByText(/local bodies/)).toBeNull();
  });
});
