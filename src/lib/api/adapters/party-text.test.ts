import { afterEach, describe, expect, it, vi } from "vitest";

const BODY = "ocd-division/country:in/state:kl/gp:221041";
const WARD = { id: `${BODY}/delimitation:2025/ward:1`, name: null, number: 1, type: "ward" };
const fact = (value: unknown) => ({ value, verified: true, claim_id: "c", source: "s", source_url: null });
const notOnRecord = { id: null, independent: false };
/** The party fact on the person's office and election. Not on record, as the API sends it: no claim, so never verified. */
const noClaim = { value: notOnRecord, verified: false, claim_id: null, source: null, source_url: null };
const unchecked = { ...fact({ id: "pap-party:in/a", short_name: { en: "AB" } }), verified: false };
const api: { party: unknown } = { party: noClaim };

vi.mock("../services", () => ({
  findPlaceBySlug: async () => ({ id: BODY, type: "local_body" }),
  getPlace: async () => ({ id: BODY, local_body_type: "gp", name: fact({ en: "Alangad" }), assembly_seats: [], coverage: [], representatives: [] }),
  getWards: async () => [{ id: WARD.id, number: 1, member: { id: "pap-person:1", name: { en: "A" } }, party: notOnRecord }],
  getComposition: async () => null,
  getFunds: async () => ({ positions: [] }),
  getLoans: async () => ({ loans: [], debt: null }),
  placeIndex: async () => ({ byId: new Map() }),
  sharedPersonSlugs: async () => new Set(),
  getRepresentatives: async () => [],
  getSourceRecord: async () => null,
  getPerson: async () => ({
    id: "pap-person:1",
    slug: "a",
    name: { en: fact("A") },
    offices: [{ level: "ward_member", role: "member", place: WARD, party: api.party, portfolio: null, start_on: null, end_on: null, is_current: true, term: "2025" }],
    elections: [
      { contest_id: "e1", election: { id: "e", name: { en: "Local body election" }, year: 2025 }, seat: WARD, party: api.party, votes: null, vote_share_pct: null, position: 1, declared_winner: true },
    ],
    affidavits: [],
    manifestos: [],
    coverage: {},
  }),
}));

const { loadPlace } = await import("./places");
const { loadPerson } = await import("./person");

/** The words, not a bare "—", in both languages. */
const expectWords = (caption: { en: string; ml: string } | undefined) => {
  expect(caption?.en).toMatch(/ · Party not on record$/);
  expect(caption?.ml).toMatch(/ · പാർട്ടി രേഖയിൽ ഇല്ല$/);
};

describe("a party not on record, in a line of text", () => {
  it("is written out in a local body's ward rows", async () => {
    const entry = await loadPlace("alangad-grama-panchayat");
    if (entry?.kind !== "panchayat") throw new Error(`expected a panchayat, got ${entry?.kind}`);
    expectWords(entry.place.wards?.rows[0].caption);
  });

  it("is written out in a person's office rows", async () => {
    expectWords((await loadPerson("pap-person:1"))?.offices[0].caption);
  });

  it("is written out in a person's election rows", async () => {
    expectWords((await loadPerson("pap-person:1"))?.elections[0].caption);
  });
});

describe("the ? mark of a person's rows", () => {
  afterEach(() => {
    api.party = noClaim;
  });

  it.each(["offices", "elections"] as const)("follows a party claim nobody has checked, not a party that is not on record (%s)", async (rows) => {
    expect((await loadPerson("pap-person:1"))?.[rows][0].awaiting).toBe(false);
    api.party = unchecked;
    expect((await loadPerson("pap-person:1"))?.[rows][0].awaiting).toBe(true);
  });
});
