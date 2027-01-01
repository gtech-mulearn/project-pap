import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  getPerson: vi.fn(),
  listManifestos: vi.fn(),
  listPromises: vi.fn(),
  getPromise: vi.fn(),
  listParties: vi.fn(),
  getWork: vi.fn(),
  getWorkRating: vi.fn(),
  placeIndex: vi.fn(),
  findPlaceBySlug: vi.fn(),
  getPlace: vi.fn(),
  getFunds: vi.fn(),
  getLoans: vi.fn(),
  listAffidavits: vi.fn(),
  getAffidavit: vi.fn(),
}));
vi.mock("../services", async (original) => ({ ...(await original<object>()), ...api }));
const loadPerson = vi.hoisted(() => vi.fn<(id: string) => Promise<object>>(async (id) => ({ id, slug: "hibi-eden", name: { en: "Hibi Eden", ml: "" }, parents: [], chain: [] })));
vi.mock("./person", () => ({ loadPerson }));
const chain = [{ avatar: "HE", href: "/mp/hibi-eden" }, { avatar: "—" }, { avatar: "76", href: "#wards" }];
vi.mock("./places", () => ({ loadPlace: async () => ({ kind: "corporation", place: { name: { en: "Kochi", ml: "" }, chain } }) }));
vi.mock("./source", async (original) => ({ ...(await original<object>()), loadSourceRecord: async (hash: string) => ({ hash }) }));

const { amountSource, loadDeclaration, loadFunds, loadManifesto, loadProfileDeclaration, loadProject, loadPromise, loadPromiseById } = await import("./records");

const manifesto = (id: string, via: "own" | "party" | "front", year: number) => ({
  id,
  via,
  title: null,
  issuer: { id, name: { en: id }, kind: via === "own" ? "person" : via },
  election: { id: `e-${year}`, name: {}, year },
  through_party: via === "own" ? null : { id: "pap-party:in/inc", name: null, short_name: { en: "INC" } },
  through_front: via === "front" ? { id: "pap-front:in/udf", name: null, short_name: { en: "UDF" } } : null,
});
const promise = (manifesto_id: string) => ({ id: `p-${manifesto_id}`, manifesto_id, text: null, topic: null, status: "no_record", evidence: [] });

describe("whose manifesto a record page shows (#38)", () => {
  beforeEach(() => {
    api.getPerson.mockResolvedValue({
      id: "x",
      elections: [],
      manifestos: [manifesto("own", "own", 2019), manifesto("inc", "party", 2024), manifesto("udf", "front", 2021)],
    });
    api.listManifestos.mockResolvedValue([]);
    api.listPromises.mockImplementation(async (_place: unknown, id: string) => [promise(id)]);
    api.getPromise.mockImplementation(async (id: string) => promise(id.slice(2)));
  });

  it("names the party or front on the manifesto page, and nobody for the person's own", async () => {
    expect((await loadManifesto("x", "2024"))?.front?.en).toBe("INC");
    expect((await loadManifesto("x", "2021"))?.front?.en).toBe("UDF");
    expect((await loadManifesto("x", "2019"))?.front).toBeUndefined();
  });

  it("names it on the promise page from the promise's own manifesto", async () => {
    expect((await loadPromise("x", "p-inc"))?.front?.en).toBe("INC");
    expect((await loadPromise("x", "p-udf"))?.front?.en).toBe("UDF");
    expect((await loadPromise("x", "p-own"))?.front).toBeUndefined();
    expect(await loadPromise("x", "p-other")).toBeNull();
  });

  it("keeps which languages a promise is on record in, though its title fills both (#249)", async () => {
    const value = (text: object | null) => ({ ...promise("udf"), text: text && { value: text, verified: true, source: "s" } });
    api.listPromises.mockResolvedValue([value({ ml: "റോഡ്" }), value({ en: "A road", ml: "റോഡ്" }), value(null)]);
    const rows = (await loadManifesto("x", "2021"))!.rows;
    expect(rows[0].title).toEqual({ en: "റോഡ്", ml: "റോഡ്" });
    expect(rows.map((r) => r.titleLangs)).toEqual([["ml"], ["en", "ml"], []]);
  });
});

describe("a promise at its own address (#136)", () => {
  const issuedBy = (id: string, en: string) => api.getPromise.mockResolvedValue({ ...promise("m"), issuer: { id, name: { en } } });

  it("needs no person: a front's or party's promise links to its page, a person's to theirs", async () => {
    api.listParties.mockResolvedValue([{ id: "pap-front:in/udf", slug: "udf" }]);
    issuedBy("pap-front:in/udf", "UDF");
    expect(await loadPromiseById("p-m")).toMatchObject({ promise: { id: "p-m" }, issuer: { name: { en: "UDF" }, href: "/party/udf" } });
    issuedBy("pap-person:x", "Hibi Eden");
    expect((await loadPromiseById("p-m"))?.issuer?.href).toBe("/candidate/pap-person:x");
  });

  it("still opens when the party list cannot be read, and is null for an unknown promise", async () => {
    api.listParties.mockRejectedValue(new Error("down"));
    issuedBy("pap-party:in/inc", "INC");
    expect((await loadPromiseById("p-m"))?.issuer).toEqual({ name: { en: "INC", ml: "INC" }, href: undefined });
    api.getPromise.mockResolvedValue(null);
    expect(await loadPromiseById("p-m")).toBeNull();
  });
});

describe("the document behind a project's amount (#63)", () => {
  const event = (type: string, value: number | null, source: string) => ({
    type,
    stage: null,
    on: null,
    order_reference: null,
    amount_paise: value === null ? null : { value, source, source_url: null, claim_id: "c", verified: true },
    source,
    source_card: null,
  });
  // Shaped like ws-mp353-2024-2025-145306: sanction, completion (no amount), payment of the same amount.
  const trail = [event("administrative_sanction", 7041400, "9a01a6a3f8cd"), event("completion_report", null, "efd6aaaf43ba"), event("other_payment", 7041400, "63de0221cd6e")];

  it("is the order that states the sanctioned amount, not a payment of the same amount", () => {
    expect(amountSource(trail, ["administrative_sanction", "revised_order"], 7041400)).toBe("9a01a6a3f8cd");
  });

  it("is the latest order when a revised order restates the amount", () => {
    const revised = [...trail, event("revised_order", 7041400, "111111111111")];
    expect(amountSource(revised, ["administrative_sanction", "revised_order"], 7041400)).toBe("111111111111");
  });

  it("is none for a sum of several releases, or when the amount or trail is missing", () => {
    const releases = [event("release", 300, "aaaaaaaaaaaa"), event("release", 200, "bbbbbbbbbbbb")];
    expect(amountSource(releases, ["release"], 500)).toBeUndefined();
    expect(amountSource(releases, ["release"], null)).toBeUndefined();
    expect(amountSource(undefined, ["release"], 500)).toBeUndefined();
  });
});

describe("who approved a work (#95)", () => {
  it("names no approver when the sanction document is only published by MoSPI", async () => {
    const mospi = { en: "Ministry of Statistics and Programme Implementation (MoSPI)" };
    api.getWork.mockResolvedValue({
      id: "pap-work:kl/mplads/ws-mp352-2025-2026-163423",
      title: null,
      status: "completed",
      sanctioned_paise: 87317900,
      proposed_by: null,
      carried_out_by: { en: "District Collector, Ernakulam", ml: "ജില്ലാ കളക്ടർ, എറണാകുളം" },
      places: [],
      site_checks: [],
      sources: [],
      paper_trail: [
        { type: "administrative_sanction", on: "2025-10-31", source: "9a01a6a3f8cd", source_card: { title: { en: "MPLADS" }, issued_by: mospi } },
      ],
    });
    api.getWorkRating.mockResolvedValue(null);
    api.placeIndex.mockResolvedValue({ byId: new Map() });
    const project = await loadProject("pap-work:kl/mplads/ws-mp352-2025-2026-163423");
    expect(project?.steps?.approved).toBeNull();
    expect(project?.steps?.carried).toEqual({ en: "District Collector, Ernakulam", ml: "ജില്ലാ കളക്ടർ, എറണാകുളം" });
  });
});

describe("the In charge here links away from the place page (#179)", () => {
  const links = ["/mp/hibi-eden", undefined, "/place/kochi-corporation#wards"];

  it("open the place page's section from a project page", async () => {
    api.getWork.mockResolvedValue({ id: "w", title: null, status: "no_record", places: [{ id: "lb", type: "local_body" }], site_checks: [], sources: [], paper_trail: [] });
    api.getWorkRating.mockResolvedValue(null);
    api.placeIndex.mockResolvedValue({ byId: new Map([["lb", { id: "lb", slug: "kochi-corporation" }]]) });
    expect((await loadProject("w"))?.place?.chain.map((c) => c.href)).toEqual(links);
  });

  it("open the place page's section from its funds page", async () => {
    api.findPlaceBySlug.mockResolvedValue({ id: "lb" });
    api.getFunds.mockResolvedValue({ positions: [] });
    api.getLoans.mockResolvedValue({ loans: [], debt: null });
    api.getPlace.mockResolvedValue({ coverage: [] });
    expect((await loadFunds("kochi-corporation"))?.place.chain.map((c) => c.href)).toEqual(links);
  });
});

describe("who recommended a work (#116)", () => {
  const loadProposedBy = async (proposed_by: object | null) => {
    api.getWork.mockResolvedValue({ id: "w", title: null, status: "no_record", proposed_by, places: [], site_checks: [], sources: [], paper_trail: [] });
    api.getWorkRating.mockResolvedValue(null);
    return (await loadProject("w"))?.steps?.recommended;
  };

  it("is the person the API names, and nobody (never a guess) when it names none", async () => {
    const name = { en: "Hibi Eden", ml: "ഹൈബി ഈഡൻ" };
    expect(await loadProposedBy({ id: "pap-person:x", name })).toEqual(name);
    expect(await loadProposedBy(null)).toBeNull();
  });
});

describe("a work's spent amount and steps (#101)", () => {
  const fact = (value: number, source: string, verified = true) => ({ value, source, source_url: null, claim_id: "c", verified });
  const step = (type: string, on: string, amount: ReturnType<typeof fact> | null, source: string) => ({
    type,
    stage: null,
    on,
    order_reference: "WS/MP352/2025-2026/163423",
    amount_paise: amount,
    source,
    source_card: null,
  });

  it("maps spent_paise and every paper-trail step, the completion report included", async () => {
    // Shaped like GET /works/pap-work:kl/mplads/ws-mp352-2025-2026-163423 on 28 Dec 2026.
    api.getWork.mockResolvedValue({
      id: "pap-work:kl/mplads/ws-mp352-2025-2026-163423",
      title: null,
      status: "in_progress",
      sanctioned_paise: 87317900,
      released_paise: null,
      spent_paise: 87317900,
      fund: { id: "pap-scheme:in/mplads", group: "mp_fund", name: { en: "Members of Parliament Local Area Development Scheme" } },
      places: [],
      site_checks: [],
      sources: [],
      paper_trail: [
        step("administrative_sanction", "2025-10-31", fact(87317900, "9a01a6a3f8cd"), "9a01a6a3f8cd"),
        step("other_payment", "2025-10-31", fact(70722000, "63de0221cd6e"), "63de0221cd6e"),
        step("other_payment", "2026-03-11", fact(16595900, "63de0221cd6e", false), "63de0221cd6e"),
        step("completion_report", "2026-09-16", null, "efd6aaaf43ba"),
      ],
    });
    api.getWorkRating.mockResolvedValue(null);
    api.placeIndex.mockResolvedValue({ byId: new Map() });
    const project = await loadProject("pap-work:kl/mplads/ws-mp352-2025-2026-163423");
    expect(project?.spentPaise).toBe(87317900);
    // The API names the fund in English only; the Malayalam page gets the site's MPLADS name.
    expect(project?.fund).toEqual({
      en: "Members of Parliament Local Area Development Scheme",
      ml: "പാർലമെന്റ് അംഗങ്ങളുടെ പ്രാദേശിക വികസന പദ്ധതി (എം.പി.ലാഡ്സ്)",
    });
    // Two payments make up the spent amount: no single document states it.
    expect(project?.spentSource).toBeUndefined();
    expect(project?.spentAwaiting).toBe(true);
    expect(project?.trail?.map((s) => [s.label.en, s.on, s.paise, s.source, s.awaiting])).toEqual([
      ["Administrative sanction", "2025-10-31", 87317900, "9a01a6a3f8cd", false],
      ["Payment", "2025-10-31", 70722000, "63de0221cd6e", false],
      ["Payment", "2026-03-11", 16595900, "63de0221cd6e", true],
      ["Completion reported", "2026-09-16", null, "efd6aaaf43ba", false],
    ]);
  });
});

describe("the funds chart when a fund has several statements (#88)", () => {
  const position = (year: number, asOf: string, paise: number, isLatest: boolean, source: string) => ({
    id: `plan@${year}/${asOf}`,
    financial_year_start: year,
    as_of: asOf,
    is_latest: isLatest,
    fund: { id: "plan", group: null, name: { en: "Plan fund" } },
    allocated_paise: { value: paise, source, source_url: null, claim_id: "c", verified: true },
    sanctioned_paise: null,
    released_paise: null,
    spent_paise: null,
  });

  it("draws one bar per fund and year, and cites only the statements it draws", async () => {
    api.findPlaceBySlug.mockResolvedValue({ id: "mcorp:252220" });
    api.getLoans.mockResolvedValue({ loans: [], debt: null });
    api.getFunds.mockResolvedValue({
      positions: [
        position(2026, "2026-12-12", 200, true, "aaaaaaaaaaaa"),
        position(2026, "2026-12-04", 100, false, "bbbbbbbbbbbb"),
        position(2025, "2025-12-04", 400, true, "cccccccccccc"),
      ],
    });
    const funds = await loadFunds("kochi-corporation");
    expect(funds?.years.map((y) => [y.key, y.bars.map((b) => b.paise)])).toEqual([
      ["2025-26", [400]],
      ["2026-27", [200]],
    ]);
    expect(funds?.sources).toEqual([{ hash: "aaaaaaaaaaaa" }, { hash: "cccccccccccc" }]);
  });
});

describe("a local body's four fund amounts (#135)", () => {
  const amount = (value: number, source: string, verified = true) => ({ value, source, source_url: null, claim_id: "c", verified });
  const position = (id: string, amounts: object) => ({
    id,
    financial_year_start: 2026,
    as_of: "2026-12-12",
    is_latest: true,
    fund: { id, group: null, name: { en: id } },
    allocated_paise: null,
    sanctioned_paise: null,
    released_paise: null,
    spent_paise: null,
    ...amounts,
  });
  beforeEach(() => {
    api.findPlaceBySlug.mockResolvedValue({ id: "mcorp:252220" });
    api.getLoans.mockResolvedValue({ loans: [], debt: null });
    api.getPlace.mockResolvedValue({ coverage: [] });
  });

  it("keeps every amount with its source, and cites them all", async () => {
    api.getFunds.mockResolvedValue({
      positions: [
        position("plan", {
          allocated_paise: amount(400, "a"),
          sanctioned_paise: amount(300, "b"),
          released_paise: amount(200, "c"),
          spent_paise: amount(100, "d", false),
        }),
      ],
    });
    const funds = await loadFunds("kochi-corporation");
    const [bar] = funds!.years[0].bars;
    expect(bar.amounts).toEqual([
      { kind: "allocated", paise: 400, awaiting: false, source: "a" },
      { kind: "sanctioned", paise: 300, awaiting: false, source: "b" },
      { kind: "released", paise: 200, awaiting: false, source: "c" },
      { kind: "spent", paise: 100, awaiting: true, source: "d" },
    ]);
    // The bar still draws the money received.
    expect([bar.paise, bar.verb.en, bar.asOf]).toEqual([200, "received", "2026-12-12"]);
    expect(funds?.sources).toEqual([{ hash: "a" }, { hash: "b" }, { hash: "c" }, { hash: "d" }]);
  });

  it("keeps a fund whose only amount is the spent one", async () => {
    api.getFunds.mockResolvedValue({ positions: [position("plan", { spent_paise: amount(100, "d") })] });
    const funds = await loadFunds("kochi-corporation");
    expect(funds?.years[0].bars.map((b) => [b.paise, b.verb.en])).toEqual([[100, "spent"]]);
  });

  it("gives the reason from the coverage register for missing funds and loans", async () => {
    api.getFunds.mockResolvedValue({ positions: [] });
    const entry = (dataset: string, state: string) => ({ dataset, state, last_checked_at: null, recorded_for: null });
    api.getPlace.mockResolvedValue({ coverage: [entry("fund_totals", "requested"), entry("local_body_loans", "missing")] });
    const { missing } = (await loadFunds("kochi-corporation"))!;
    expect([missing.funds?.en, missing.loans?.en]).toEqual(["Requested by RTI", "No official record found"]);

    api.getPlace.mockResolvedValue({ coverage: [entry("fund_totals", "available")] });
    expect((await loadFunds("kochi-corporation"))?.missing).toEqual({ funds: null, loans: null });
  });
});

describe("whose money a declaration shows (#117)", () => {
  const line = (owner: string | null) => ({ id: `l-${owner}`, kind: "movable", type: null, owner, amount_paise: null, description: null, is_subtotal: false });
  const ownOnly = async (assets: (string | null)[], liabilities: (string | null)[] = []) => {
    api.listAffidavits.mockResolvedValue([{ id: "a" }]);
    api.getAffidavit.mockResolvedValue({
      totals: { movable_paise: null, immovable_paise: null, assets_paise: null, liabilities_paise: null },
      assets: assets.map(line),
      liabilities: liabilities.map(line),
      education: [],
      cases: [],
    });
    return (await loadDeclaration("x"))?.declaration?.moneyOwnOnly;
  };

  it("is the candidate's own only when every line says so", async () => {
    expect(await ownOnly(["self", "self"], ["self"])).toBe(true);
    expect(await ownOnly(["self", "spouse"])).toBe(false);
    expect(await ownOnly(["self"], ["dependant"])).toBe(false);
    expect(await ownOnly(["self", null])).toBe(false);
    expect(await ownOnly([])).toBe(false);
  });
});

describe("a declaration on the person's page", () => {
  it("tells a failed load from one not added", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    api.listAffidavits.mockResolvedValueOnce([]);
    expect(await loadProfileDeclaration("x")).toBeNull();
    api.listAffidavits.mockRejectedValueOnce(new Error("down"));
    expect(await loadProfileDeclaration("x")).toBe("failed");
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});

describe("the name and occupation of a declaration in Malayalam", () => {
  const fact = (value: unknown) => ({ value, claim_id: "c", source: "s", verified: true });
  const personal = async (occupation: object, name: object = { en: "V. E. Abdul Gafoor", ml: "വി. ഇ. അബ്ദുൽ ഗഫൂർ" }) => {
    loadPerson.mockResolvedValueOnce({ id: "x", name, declarationId: "a" });
    api.getAffidavit.mockResolvedValue({
      name_in_affidavit: fact("Abdul Gafoor V.E"),
      occupation: fact(occupation),
      assets: [],
      liabilities: [],
      totals: { movable_paise: null, immovable_paise: null, liabilities_paise: null },
      education: [],
      cases: [],
    });
    return (await loadDeclaration("x"))?.declaration?.personal.map((row) => row.value.value);
  };

  it("shows the Malayalam name on record and the occupation's Malayalam, however it is typed", async () => {
    for (const en of ["Lawyer", "Lawyer.", "LAWYER"]) {
      expect(await personal({ en })).toEqual([{ en: "Abdul Gafoor V.E", ml: "വി. ഇ. അബ്ദുൽ ഗഫൂർ" }, { en, ml: "അഭിഭാഷകവൃത്തി" }]);
    }
  });

  it("keeps the API's own Malayalam, and the declared text when there is none", async () => {
    expect((await personal({ en: "Lawyer", ml: "വക്കീൽ" }))?.[1].ml).toBe("വക്കീൽ");
    expect(await personal({ en: "Potter" }, { en: "Abdul", ml: "Abdul" })).toEqual([
      { en: "Abdul Gafoor V.E", ml: "Abdul Gafoor V.E" },
      { en: "Potter", ml: "Potter" },
    ]);
  });
});
