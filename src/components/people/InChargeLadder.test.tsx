// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { councillorFixture, headFixture, mpFixture, personFixture } from "@/lib/person/person.fixture";
import { loadPersonOverview } from "@/lib/person/person";
import { InChargeLadder } from "./InChargeLadder";

/** The API behind loadPersonOverview, for one MP; the MLA list answers what `mlas` says. */
const mlas = vi.hoisted(() => ({ list: async (): Promise<unknown[]> => [] }));
vi.mock("@/lib/api/services", async (original) => ({
  ...(await original<typeof import("@/lib/api/services")>()),
  officeHoldersByKey: async () => [
    { level: "mp", role: "mp", is_current: true, term: "2024", place: { id: "pc:12", name: { en: "Ernakulam" } }, person: { id: "pap-person:1", name: { en: "Hibi Eden" } } },
  ],
  getPerson: async () => ({ id: "pap-person:1", name: {}, offices: [], elections: [], affidavits: [], manifestos: [], coverage: {} }),
  getPlace: async () => null,
  listChildPlaces: async () => Array(7).fill({ type: "assembly_constituency" }),
  listPeople: () => mlas.list(),
  listManifestos: async () => [],
  listParties: async () => [],
}));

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

  it("on an MP's page, says how many MLAs are on record and how many seats are not added yet", () => {
    const { rerender } = render(<InChargeLadder lang="en" person={{ ...mpFixture, mlaCount: 1 }} />);
    expect(screen.getByText("1 MLA on record · 6 seats not added yet")).toBeTruthy();
    // The seat count is never shown as an MLA count, in the text or in the circle.
    expect(screen.queryByText(/7/)).toBeNull();
    rerender(<InChargeLadder lang="en" person={{ ...mpFixture, mlaCount: 6 }} />);
    expect(screen.getByText("6 MLAs on record · 1 seat not added yet")).toBeTruthy();
    rerender(<InChargeLadder lang="ml" person={{ ...mpFixture, mlaCount: 4 }} />);
    expect(screen.getByText("രേഖയിലുള്ള 4 എം.എൽ.എമാർ · 3 മണ്ഡലങ്ങൾ ഇതുവരെ ചേർത്തിട്ടില്ല")).toBeTruthy();
  });

  it("on an MP's page, says MLAs are not added yet when none are on record", () => {
    const { rerender } = render(<InChargeLadder lang="en" person={{ ...mpFixture, mlaCount: 0 }} />);
    expect(screen.getByText("MLAs: not added yet")).toBeTruthy();
    expect(screen.getByText("—")).toBeTruthy();
    expect(screen.queryByText(/0/)).toBeNull();
    rerender(<InChargeLadder lang="ml" person={{ ...mpFixture, mlaCount: 0 }} />);
    expect(screen.getByText("എം.എൽ.എമാർ: ഇതുവരെ ചേർത്തിട്ടില്ല")).toBeTruthy();
    expect(screen.getByText("—")).toBeTruthy();
  });

  it("on an MP's page, hides the MLA rung when the MLA list cannot be read", async () => {
    mlas.list = async () => [{ place: { id: "ac:77" }, is_current: true }];
    render(<InChargeLadder lang="en" person={(await loadPersonOverview("hibi-eden"))!} />);
    expect(screen.getByText("1 MLA on record · 6 seats not added yet")).toBeTruthy();
    cleanup();
    mlas.list = async () => {
      throw new Error("503");
    };
    render(<InChargeLadder lang="en" person={(await loadPersonOverview("hibi-eden"))!} />);
    expect(screen.getByRole("link", { name: /Hibi Eden/ }).getAttribute("href")).toBe("/mp/hibi-eden");
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.queryByText(/MLA/)).toBeNull();
  });

  it("on an MLA's page, says local bodies are not added yet instead of 0", () => {
    const notLoaded = { ...person, localBodyCount: 0, localBodyCounts: {}, localBodiesAdded: false };
    const { rerender } = render(<InChargeLadder lang="en" person={notLoaded} />);
    expect(screen.getByText("Local bodies: not added yet")).toBeTruthy();
    expect(screen.queryByText(/0/)).toBeNull();
    rerender(<InChargeLadder lang="ml" person={notLoaded} />);
    expect(screen.getByText("തദ്ദേശ സ്ഥാപനങ്ങൾ: ഇതുവരെ ചേർത്തിട്ടില്ല")).toBeTruthy();
    // A real 0: the register says the list is complete.
    rerender(<InChargeLadder lang="en" person={{ ...notLoaded, localBodiesAdded: true }} />);
    expect(screen.getByText("0 local bodies")).toBeTruthy();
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
