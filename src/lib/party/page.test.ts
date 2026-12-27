import { describe, expect, it } from "vitest";
import type { Fact, PartyDetail } from "@/lib/api/types";
import { partyPage } from "./page";

const fact = <T,>(value: T, verified = true): Fact<T> =>
  ({ value, verified, claim_id: "c", source: "abcdefabcdef", source_url: "https://example.org" }) as Fact<T>;

const ref = (id: string, short: string, name: string) => ({ id, short_name: { en: short }, name: { en: name } });

const udf: PartyDetail = {
  id: "pap-front:in/udf",
  slug: "udf",
  kind: "front",
  name: fact({ en: "United Democratic Front", ml: "ഐക്യ ജനാധിപത്യ മുന്നണി" }),
  short_name: fact({ en: "UDF" }),
  seats: { ward_member: 427, mla: 12, mp: 3 },
  fronts: null,
  // In the API's order (oldest first), not alphabetical.
  members: [
    { membership_id: "m1", party: ref("pap-party:in/kec_j", "KEC(J)", "Kerala Congress (Jacob)"), from_on: fact("2001-05-01"), to_on: fact(null), is_current: true },
    { membership_id: "m2", party: ref("pap-party:in/inc", "INC", "Indian National Congress"), from_on: fact("1979-01-01", false), to_on: fact(null), is_current: true },
    { membership_id: "m3", party: ref("pap-party:in/jd_s", "JD(S)", "Janata Dal (Secular)"), from_on: fact("2009-01-01"), to_on: fact("2018-06-30"), is_current: false },
  ],
  manifestos: [],
  representatives: [],
};

const slugs = new Map([
  ["pap-party:in/inc", "inc"],
  ["pap-party:in/jd_s", "jd-s"],
]);

describe("partyPage", () => {
  it("lists a front's parties alphabetically with their dates, linking each by slug", () => {
    const page = partyPage(udf, slugs);
    expect(page.kind).toBe("front");
    expect(page.short).toBe("UDF");
    expect(page.links.map((l) => l.short)).toEqual(["INC", "JD(S)", "KEC(J)"]);
    expect(page.links[0]).toMatchObject({ slug: "inc", from: "1979-01-01", to: null, current: true, awaiting: true });
    expect(page.links[1]).toMatchObject({ slug: "jd-s", to: "2018-06-30", current: false, awaiting: false });
    // No slug in GET /parties: shown, not linked.
    expect(page.links[2].slug).toBeNull();
  });

  it("keeps seats in the official order of offices, never by size", () => {
    expect(partyPage(udf, slugs).seats).toEqual([
      { level: "mp", count: 3 },
      { level: "mla", count: 12 },
      { level: "ward_member", count: 427 },
    ]);
  });

  it("reads a party's fronts the same way", () => {
    const inc: PartyDetail = {
      ...udf,
      id: "pap-party:in/inc",
      slug: "inc",
      kind: "party",
      members: null,
      fronts: [{ membership_id: "m2", front: ref("pap-front:in/udf", "UDF", "United Democratic Front"), from_on: fact("1979-01-01"), to_on: null, is_current: true }],
    };
    const page = partyPage(inc, new Map([["pap-front:in/udf", "udf"]]));
    expect(page.links).toEqual([
      { slug: "udf", short: "UDF", name: { en: "United Democratic Front" }, from: "1979-01-01", to: null, current: true, awaiting: false },
    ]);
  });

  it("lists people alphabetically and marks an unchecked name", () => {
    const holder = (name: string) => ({
      level: "mla" as const,
      role: "mla",
      place: { id: "ocd-division/country:in/state:kl/ac:79", name: { en: "Paravur" }, number: 79, type: "assembly_constituency" as const },
      party: null,
      portfolio: null,
      start_on: null,
      end_on: null,
      is_current: true,
      term: "2026",
      person: { id: `pap-person:${name}`, name: { en: name } },
    });
    const page = partyPage({ ...udf, name: fact({ en: "UDF" }, false), representatives: [holder("V. D. Satheesan"), holder("Anwar Sadath")] }, slugs);
    expect(page.people.map((p) => p.name.en)).toEqual(["Anwar Sadath", "V. D. Satheesan"]);
    expect(page.nameAwaiting).toBe(true);
  });
});
