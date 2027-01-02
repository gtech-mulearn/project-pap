import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() =>
  Object.fromEntries(["getAffidavit", "getChangesPage", "getContest", "getPerson", "getPlace", "getPromise", "getSourceRecord", "getWork", "listParties"].map((name) => [name, vi.fn()])),
);
vi.mock("@/lib/api/services", () => api);
const { changesHref, fieldLabel, kindLabel, loadChanges, officeOf, readFilters, textParts, valueText } = await import(".");

const change = (type: string, id: string) => ({ type, id, claim_id: `${type}-${id}`, field: "name.en", old_value: null, new_value: "x" });
const answer = (data: unknown[], next?: string) => api.getChangesPage.mockResolvedValue({ data, meta: { total: 99 }, links: { self: "", next } });

beforeEach(() => vi.resetAllMocks());

describe("the change log (#114)", () => {
  it("follows links.next and keeps the filters", async () => {
    answer([], "/api/v1/changes?order=newest&type=person&corrections=true&limit=20&after=claim-20");
    const { filters, next, total } = await loadChanges({ type: "person", corrections: "true" });
    expect(api.getChangesPage).toHaveBeenCalledWith("person", true, "", "");
    expect(total).toBe(99);
    expect(changesHref({ ...filters, after: next! })).toBe("/changes?type=person&corrections=true&after=claim-20");
    answer([]);
    expect((await loadChanges({})).next).toBeNull();
  });

  it("treats a kind the API does not know as no filter", () => {
    expect(readFilters({ type: "constructor", corrections: "yes" })).toEqual({ type: "", corrections: false, id: "", after: "" });
  });

  it("reads each record once, and still shows a change whose record cannot be read", async () => {
    api.getPerson.mockResolvedValue({ name: { en: { value: "Hibi Eden" } } });
    api.getWork.mockRejectedValue(new Error("network"));
    api.getPlace.mockResolvedValue({ type: "ward", number: 3, local_body: { slug: "alangad-grama-panchayat", name: { en: "Alangad" } } });
    answer([change("person", "p"), change("person", "p"), change("work", "w"), change("ward", "gp:1/delimitation:2025/ward:3"), change("office_term", "o")]);
    const { rows } = await loadChanges({});
    expect(api.getPerson).toHaveBeenCalledTimes(1);
    expect(rows.map((row) => row.record && [row.record.name?.en, row.record.href])).toEqual([
      ["Hibi Eden", "/candidate/p"],
      ["Hibi Eden", "/candidate/p"],
      null,
      ["Ward 3, Alangad", "/ward/alangad-grama-panchayat-2025-ward-3"],
      null,
    ]);
  });

  it("names fields and kinds, and turns an unknown code into words", () => {
    expect(fieldLabel("category_code", "en")).toBe("Type of work");
    expect(fieldLabel("title.ml", "en")).toBe("Title (in Malayalam)");
    expect(fieldLabel("some_new_code", "ml")).toBe("Some new");
    expect(kindLabel("site_visit").en).toBe("Site visit");
  });

  it.each([
    ["is_multi_seat", false, "No"],
    ["declared_case_count", 0, "0"],
    ["electors", 1206698, "12,06,698"],
    ["amount_paise", 6200000000, "₹6.2 Cr"],
    ["sanction_financial_year_start", 2026, "2026-27"],
    ["recommended_on", "2026-07-15", "15 Jul 2026"],
    ["category_code", "normal_others", "Normal others"],
    ["other_spellings", ["SUCI(C)", "SUCI"], "SUCI(C), SUCI"],
    ["party_id", "pap-party:in/inc", "A record on file"],
    ["statement.en", "See pap-work:kl/mplads/row-1, and (ocd-division/country:in).", "See A record on file, and (A record on file)."],
    ["extra", { id: "pap-party:in/inc" }, '{"id":"A record on file"}'],
    ["name.en", null, null],
  ])("shows %s %j as %j", (field, value, text) => {
    expect(valueText(field, value, "en")).toBe(text);
  });
});

const KL = "ocd-division/country:in/state:kl";
const PERSON = "pap-person:01a2a130-f79a-772f-bbe4-b27fbcda90f5";
const named = (en: string, ml = en) => ({ value: { en, ml } });

describe("whose record a change is (#230)", () => {
  beforeEach(() => {
    api.getPerson.mockResolvedValue({ name: { en: { value: "Hibi Eden" } } });
    api.getWork.mockResolvedValue({ title: named("Road"), fund: { id: "pap-scheme:in/mplads", name: { en: "MP fund" } } });
    api.getPromise.mockResolvedValue({ text: named("A promise") });
    api.getContest.mockResolvedValue({ seat: { name: { en: "Paravur" }, number: 78 } });
    api.getSourceRecord.mockResolvedValue({});
    api.listParties.mockResolvedValue([
      { id: "pap-party:in/bdjs", slug: "bdjs", name: { en: "BDJS" } },
      { id: "pap-party:in/inc", slug: "inc", name: { en: "Congress", ml: "കോൺഗ്രസ്" } },
      { id: "pap-front:in/udf", slug: "udf", name: { en: "UDF" } },
    ]);
    api.getPlace.mockImplementation(async (id: string) => {
      if (id.includes("/ward:")) return { type: "ward", number: 76, local_body: { slug: "kochi-corporation", name: { en: "Kochi" } } };
      if (id.includes("/district:")) return { type: "district", slug: "ernakulam", name: named("Ernakulam", "എറണാകുളം") };
      return id === KL ? { type: "state", slug: "keralam", name: named("Keralam") } : { type: "local_body", slug: "kochi-corporation", name: named("Kochi") };
    });
  });

  // Real IDs of the live API (31 Dec 2026).
  const promise = "/promise/pap-promise%3Aeci%2Fkl%2F2026-04%2Fac-general%23pap-front%3Ain%2Fudf%40ml%234";
  it.each([
    ["office_term", `pap-term:${KL}/mcorp:252220#deputy_mayor@2025-2030`, "Kochi", "/place/kochi-corporation"],
    ["office_term", `pap-term:${KL}#chief_minister@2026`, null, null], // a state has no page
    ["legislature_term", `pap-legislature:${KL}/mcorp:252220#local_council@2025-2030`, "Kochi", "/place/kochi-corporation"],
    ["place_overlap", `pap-overlap:${KL}/mcorp:252220/delimitation:2025/ward:76@${KL}/delimitation:2008/ac:80`, "Ward 76, Kochi", "/ward/kochi-corporation-2025-ward-76"],
    ["money_event", "pap-moneyevent:kl/mplads/ws-mp18264-2025-2026-160512#completion_report@2026-12-24#33ae1549", "Road", "/projects/pap-work%3Akl%2Fmplads%2Fws-mp18264-2025-2026-160512"],
    ["evidence_link", "pap-evidence:eci/kl/2026-04/ac-general#pap-front:in/udf@ml#4#progress_report@2026-06-19#b2ce05409ea6", "A promise", promise],
    ["government_claim", "pap-govclaim:pap-promise:eci/kl/2026-04/ac-general#pap-front:in/udf@ml#4#99b864612815", "A promise", promise],
    ["front_membership", "pap-frontmember:pap-front:in/nda#pap-party:in/bdjs@2026-02-14", "BDJS", "/party/bdjs"],
    ["person_link", `pap-personlink:${PERSON}#official_profile_page:6d40eb5a203b`, "Hibi Eden", `/candidate/${PERSON}`],
    ["manifesto", "pap-manifesto:eci/in/2024-04/pc-general#pap-party:in/inc@en", "Congress", "/party/inc"],
    ["manifesto", "pap-manifesto:eci/kl/2021-04/ac-general#pap-front:in/udf@ml", "UDF", "/party/udf"],
    ["contest", `pap-contest:eci/kl/2026-04/ac-general#${KL}/delimitation:2008/ac:78`, "Paravur", `/results/${encodeURIComponent(`pap-contest:eci/kl/2026-04/ac-general#${KL}/delimitation:2008/ac:78`)}`],
    ["district", `${KL}/district:555`, null, null],
    ["election", "pap-election:eci/in/2024-04/pc-general", null, null],
    ["fund_scheme", "pap-scheme:in/mplads", null, null],
    ["money_event", "pap-moneyevent:odd", null, null],
  ])("%s %s", async (type, id, name, href) => {
    answer([change(type, id)]);
    const { record } = (await loadChanges({})).rows[0];
    expect([record?.name?.en ?? null, record?.href ?? null]).toEqual([name, href]);
  });

  it("names the records that values point at, each read once", async () => {
    const value = (type: string, id: string, field: string, new_value: unknown) => ({ ...change(type, id), claim_id: field + id, field, new_value });
    answer([
      value("office_term", "t1", "person_id", PERSON),
      value("office_term", "t2", "person_id", PERSON),
      value("office_term", "t1", "party_id", "pap-party:in/inc"),
      value("constituency", `${KL}/delimitation:2008/ac:80`, "district_ids", [`${KL}/district:555`, "ocd-division/country:xx/gone"]),
      value("work", "pap-work:w", "scheme_id", "pap-scheme:in/mplads"),
      value("legislature_term", "l", "election_id", "pap-election:sec/kl/2025-12/lb-general"),
    ]);
    const known = api.getPlace.getMockImplementation()!;
    api.getPlace.mockImplementation(async (id: string) => (id.endsWith("gone") ? null : known(id)));
    const { rows, names } = await loadChanges({});
    const texts = (lang: "en" | "ml") => rows.map((row) => valueText(row.change.field, row.change.new_value, lang, names));
    expect(texts("en")).toEqual(["Hibi Eden", "Hibi Eden", "Congress", "Ernakulam, A record on file", "MP fund", "A record on file"]);
    expect(texts("ml").slice(2, 4)).toEqual(["കോൺഗ്രസ്", expect.stringMatching(/^എറണാകുളം, /)]);
    expect(texts("ml").join()).not.toMatch(/pap-|ocd-/);
    expect(api.getPerson).toHaveBeenCalledTimes(1);
  });

  it("still shows the change when a name cannot be read", async () => {
    api.getPerson.mockRejectedValue(new Error("network"));
    answer([{ ...change("office_term", "t"), field: "person_id", new_value: PERSON }]);
    const { rows, names, leftOut } = await loadChanges({});
    expect([rows.length, leftOut, valueText("person_id", PERSON, "en", names)]).toEqual([1, 0, "A record on file"]);
  });
});

describe("the office of a term (#230)", () => {
  it.each([
    ["office_term", `pap-term:${KL}/gp:221121#president@2025-2030`, "President", "പ്രസിഡന്റ്"],
    ["office_term", `pap-term:${KL}/gp:221121#vice_president@2025-2030`, "Vice president", "Vice president"],
    ["office_term", `pap-term:${KL}#chief_minister@2026`, "Chief Minister", "മുഖ്യമന്ത്രി"],
    ["office_term", `pap-term:${KL}#minister:minister-for-fisheries@2026`, "Minister", "മന്ത്രി"],
    // None named, or not one to rely on: left out.
    ["office_term", "pap-term:odd", undefined, undefined],
    ["office_term", `pap-term:${KL}/gp:221121#@2025-2030`, undefined, undefined],
    ["office_term", `pap-term:${KL}/gp:221121#unknown@2025-2030`, undefined, undefined],
    ["office_term", `pap-term:${KL}/gp:221121#7f3a@2025-2030`, undefined, undefined],
    ["office_term", `pap-term:${KL}/mcorp:252220#standing_committee_chairperson@2025-2030`, undefined, undefined],
    ["legislature_term", `pap-legislature:${KL}/mcorp:252220#local_council@2025-2030`, undefined, undefined],
  ])("%s %s", (type, id, en, ml) => {
    const office = officeOf({ type, id });
    expect([office?.en, office?.ml]).toEqual([en, ml]);
  });
});

describe("names in a reason (#230)", () => {
  const names = new Map([
    ["pap-party:in/inc", { en: "Congress", ml: "കോൺഗ്രസ്" }],
    ["pap-party:in/x", { en: "Party X", ml: "Party X" }], // no Malayalam on record
  ]);

  it("gives each name its own language, and the text around it none", () => {
    expect(textParts("From pap-party:in/inc to pap-party:in/x, pap-party:in/gone.", "ml", names)).toEqual([
      { text: "From " },
      { text: "കോൺഗ്രസ്", nameLang: "ml" },
      { text: " to " },
      { text: "Party X", nameLang: "en" },
      { text: ", " },
      { text: "രേഖയിലുള്ള ഒരു വിവരം", nameLang: "ml" },
      { text: "." },
    ]);
    expect(textParts("No record.", "en", names)).toEqual([{ text: "No record." }]);
  });
});

describe("names in values (#230)", () => {
  it("reads at most 20 people and places a page, and never shows an ID for the rest", async () => {
    api.getPerson.mockImplementation(async (id: string) => ({ name: { en: { value: `Name ${id.slice(-2)}` } } }));
    const ids = Array.from({ length: 30 }, (_, i) => `pap-person:${10 + i}`);
    answer([{ ...change("election", "e"), field: "people", new_value: ids }]);
    const text = valueText("people", ids, "en", (await loadChanges({})).names)!;
    expect(api.getPerson).toHaveBeenCalledTimes(20);
    expect(text).toMatch(/^Name 10, .*Name 29, A record on file/);
    expect(text).not.toContain("pap-");
  });

  it("leaves a web address that holds the letters as it is", () => {
    expect(valueText("url", "https://pap-media.example.org/pap-x.pdf", "en")).toBe("https://pap-media.example.org/pap-x.pdf");
  });
});

describe("criminal cases (#230)", () => {
  // Made-up cases: the rule is the affidavit's list, not these IDs.
  const affidavit = (n: number, person = PERSON) => `pap-affidavit:eci/xx/${n}#${KL}/delimitation:2008/pc:1#${person}@undated`;
  const [ONE, TWO] = [affidavit(1), affidavit(2)];
  const file = (id: string, cases: [slug: string, number: string | null][], more = {}) => ({
    person: { id: PERSON, name: { en: "Hibi Eden", ml: "ഹൈബി ഈഡൻ" } },
    election: { name: { en: "Lok Sabha 2024", ml: "ലോകസഭ 2024" } },
    cases: cases.map(([slug, number]) => ({ id: `${id}#case:${slug}`, case_number: number && { value: number } })),
    ...more,
  });
  const row = (id: string, claim: string) => ({ ...change("affidavit_case", id), claim_id: claim, field: "sentence.en", new_value: "Fined" });

  it("titles each case in both languages and reads its affidavit once", async () => {
    api.getAffidavit.mockResolvedValue(file(ONE, [["a", "ST 1/2019"], ["row-case-7", null]]));
    answer([row(`${ONE}#case:a`, "1"), row(`${ONE}#case:a`, "2"), row(`${ONE}#case:row-case-7`, "3")]);
    const { rows, leftOut } = await loadChanges({});
    expect(rows.map((r) => r.record?.name?.en)).toEqual([
      "Case ST 1/2019 in the Lok Sabha 2024 affidavit of Hibi Eden",
      "Case ST 1/2019 in the Lok Sabha 2024 affidavit of Hibi Eden",
      "Case in the Lok Sabha 2024 affidavit of Hibi Eden",
    ]);
    expect(rows[0].record?.name?.ml).toMatch(/ഹൈബി ഈഡൻ.*ലോകസഭ 2024.*ST 1\/2019/);
    expect(rows[0].record?.href).toBe(`/candidate/${PERSON}/declaration`);
    expect(leftOut).toBe(0);
    expect(api.getAffidavit.mock.calls).toEqual([[ONE]]);
  });

  it("leaves out a case its affidavit no longer lists, and keeps its neighbours", async () => {
    api.getAffidavit.mockResolvedValue(file(ONE, [["a", "ST 1/2019"]]));
    answer([row(`${ONE}#case:a`, "1"), row(`${ONE}#case:gone`, "2"), change("election", "e")]);
    const { rows, leftOut, total } = await loadChanges({});
    expect(rows.map((r) => r.change.id)).toEqual([`${ONE}#case:a`, "e"]);
    expect([leftOut, total]).toEqual([1, 99]);
    answer([row(`${ONE}#case:gone`, "2")]);
    expect(await loadChanges({ id: `${ONE}#case:gone` })).toMatchObject({ rows: [], leftOut: 1 });
  });

  it.each([
    ["the request fails", () => Promise.reject(new Error("network"))],
    ["there is no such affidavit", async () => null],
    ["it has no person", async () => file(TWO, [["a", "1"]], { person: null })],
    ["the person has no name", async () => file(TWO, [["a", "1"]], { person: { id: PERSON, name: {} } })],
    ["it is another person's", async () => file(TWO, [["a", "1"]], { person: { id: "pap-person:other", name: { en: "X" } } })],
    ["it has no election", async () => file(TWO, [["a", "1"]], { election: null })],
  ])("leaves its cases out and keeps the other rows when %s", async (_, read) => {
    api.getAffidavit.mockImplementation((id: string) => (id === TWO ? read() : Promise.resolve(file(ONE, [["a", "1"]]))));
    answer([row(`${TWO}#case:a`, "1"), row(`${ONE}#case:a`, "2"), change("election", "e")]);
    const { rows, leftOut } = await loadChanges({});
    expect(rows.map((r) => r.change.claim_id)).toEqual(["2", "election-e"]);
    expect(leftOut).toBe(1);
  });

  it("neither skips nor repeats entries over pages with cases left out", async () => {
    api.getAffidavit.mockResolvedValue(file(ONE, [["a", "1"]]));
    // The last entry of the first page is one left out: the cursor is still the API's.
    const log = [change("election", "e1"), row(`${ONE}#case:gone`, "c2"), row(`${ONE}#case:gone`, "c3"), row(`${ONE}#case:a`, "c4"), change("election", "e5")];
    api.getChangesPage.mockImplementation(async (_t: string, _c: boolean, _i: string, after: string) => {
      const from = after ? log.findIndex((c) => c.claim_id === after) + 1 : 0;
      const data = log.slice(from, from + 2);
      return { data, meta: { total: log.length }, links: { next: from + 2 < log.length ? `/changes?after=${data[1].claim_id}` : null } };
    });
    const seen: string[] = [];
    const cursors: (string | null)[] = [];
    for (let after: string | null = ""; after !== null; after = cursors[cursors.length - 1]) {
      const page = await loadChanges({ after });
      seen.push(...page.rows.map((r) => r.change.claim_id));
      cursors.push(page.next);
    }
    expect(seen).toEqual(["election-e1", "c4", "election-e5"]);
    expect(cursors).toEqual(["c2", "c4", null]);
  });
});
