// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PartyRefApi } from "@/lib/api/types";
import { loadPersonOverview } from "@/lib/person/person";
import { PersonHeader } from "./PersonHeader";

/** The API behind loadPersonOverview, for one MLA and the MP above them, both of the party `api.party`. */
const api = vi.hoisted(() => ({ party: null as unknown }));
const fact = (value: unknown) => ({ value, verified: true, claim_id: "c", source: "s", source_url: null });
vi.mock("@/lib/api/services", async (original) => ({
  ...(await original<typeof import("@/lib/api/services")>()),
  officeHoldersByKey: async () => [
    { level: "mla", role: "mla", is_current: true, term: "2026", party: fact(api.party), place: { id: "ac:77", name: { en: "Kalamassery" } }, person: { id: "pap-person:1", name: { en: "A" } } },
  ],
  getPerson: async () => ({ id: "pap-person:1", name: {}, offices: [], elections: [], affidavits: [], manifestos: [], coverage: {} }),
  getPlace: async () => ({
    summary: { local_body_count: 0 },
    representatives: [{ level: "mp", role: "mp", is_current: true, party: fact(api.party), person: { id: "pap-person:2", name: { en: "B" } } }],
  }),
  listManifestos: async () => [],
  listParties: async () => [],
}));

afterEach(cleanup);

const load = async (party: PartyRefApi) => {
  api.party = party;
  return (await loadPersonOverview("a"))!;
};

describe("the party on a person's page", () => {
  it("is IND for an independent, in the header and on the MP's link", async () => {
    const person = await load({ id: null, independent: true });
    render(<PersonHeader lang="en" person={person} />);
    expect(screen.getByText("IND")).toBeTruthy();
    expect(screen.getByText("Independent")).toBeTruthy();
    expect(person.mp?.party).toEqual({ short: { en: "IND" }, status: "independent" });
  });

  it("is said to be not on record when the ID is null and the API does not say independent", async () => {
    const person = await load({ id: null, independent: false });
    render(<PersonHeader lang="en" person={person} />);
    expect(screen.getByText("Party not on record")).toBeTruthy();
    expect(screen.queryByText("IND")).toBeNull();
    expect(person.mp?.party).toEqual({ short: { en: "—" }, status: "not_on_record" });
  });
});
