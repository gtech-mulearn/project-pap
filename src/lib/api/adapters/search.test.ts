import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PinWards, SearchHit } from "../types";

const api = vi.hoisted(() => ({ search: vi.fn(), listParties: vi.fn(), placeIndex: vi.fn(), sharedPersonSlugs: vi.fn(), getMapConfig: vi.fn(), getPinWards: vi.fn() }));
vi.mock("../services", async (original) => ({ ...(await original<object>()), ...api }));

const { loadSearch, loadSuggestions } = await import("./search");

const ac = { id: "ac:83", type: "assembly_constituency", slug: "thrikkakara", name: { value: { en: "Thrikkakara" } } };
const hit = (type: SearchHit["type"], id: string, more: Partial<SearchHit> = {}): SearchHit => ({
  id,
  type,
  subtype: null,
  name: { en: id },
  slug: null,
  score: 1,
  url: null,
  ...more,
});
const PROMISE = "pap-promise:eci/kl/2026-04/ac-general#pap-front:in/udf@ml#873";
/** One hit of every type. The Record makes a new API type fail the type check until it is added here. */
const HITS: Record<SearchHit["type"], SearchHit> = {
  person: hit("person", "pap-person:x"),
  place: hit("place", ac.id, { subtype: "assembly_constituency" }),
  party: hit("party", "pap-front:in/udf", { slug: "udf", name: { en: "UDF" } }),
  promise: hit("promise", PROMISE, { subtype: "roads", name: { ml: "കുടിവെള്ള എ.ടി.എം" } }),
  work: hit("work", "pap-work:kl/1"),
  source: hit("source", "pap-src:1", { slug: "f5e7006976f1", subtype: "manifesto" }),
  election: hit("election", "pap-election:1"),
};
const answer = (data: SearchHit[], counts?: object) => api.search.mockResolvedValue({ data, meta: { lang: "en", counts } });

describe("loadSearch (#136)", () => {
  beforeEach(() => {
    api.placeIndex.mockResolvedValue({ byId: new Map([[ac.id, ac]]) });
    api.sharedPersonSlugs.mockResolvedValue(new Set());
    api.listParties.mockResolvedValue([
      { id: "pap-front:in/udf", slug: "udf", name: { en: "United Democratic Front", ml: "ഐക്യ ജനാധിപത്യ മുന്നണി" }, short_name: { en: "UDF" } },
    ]);
  });

  it("drops no kind that has a page; only elections, which have none, are left out", async () => {
    answer(Object.values(HITS));
    const { results, counts } = await loadSearch("water");
    expect(Object.fromEntries(results.map((r) => [r.kind, r.href]))).toEqual({
      person: "/candidate/pap-person:x",
      place: "/place/thrikkakara",
      party: "/party/udf",
      promise: `/promise/${encodeURIComponent(PROMISE)}`,
      project: "/projects/pap-work%3Akl%2F1",
      source: "/source/f5e7006976f1",
    });
    expect(counts).toEqual({ person: 1, place: 1, party: 1, promise: 1, project: 1, source: 1 });
  });

  it("says what kind of document a source is, never its code (#237)", async () => {
    answer(["affidavit_form_26", "gazette_notice", null].map((subtype, i) => hit("source", `pap-src:${i}`, { slug: `f5e7006976f${i}`, subtype })));
    expect((await loadSearch("water")).results.map((r) => r.caption)).toEqual([
      { en: "Candidate affidavit (Form 26)", ml: "സ്ഥാനാർഥി സത്യവാങ്മൂലം (ഫോം 26)" },
      { en: "Gazette notice", ml: "ഉറവിട രേഖ" },
      { en: "Source record", ml: "ഉറവിട രേഖ" },
    ]);
  });

  it("names parties and promises in Malayalam", async () => {
    answer([HITS.party, HITS.promise]);
    const [party, promise] = (await loadSearch("water")).results;
    expect([party.title.ml, party.caption.ml]).toEqual(["ഐക്യ ജനാധിപത്യ മുന്നണി", "UDF · മുന്നണി"]);
    expect(promise.title.ml).toBe("കുടിവെള്ള എ.ടി.എം");
    expect(promise.caption.ml).toBe("വാഗ്ദാനം · UDF · റോഡുകൾ");
  });

  it("keeps a party's short name, and names no issuer, when the party list cannot be read", async () => {
    api.listParties.mockRejectedValue(new Error("down"));
    answer([HITS.party, HITS.promise]);
    const [party, promise] = (await loadSearch("udf")).results;
    expect([party.title.en, party.caption.en]).toEqual(["UDF", "Front (alliance)"]);
    expect(promise.caption.en).toBe("Promise · Roads");
  });

  it("counts every match the API found, less the hits the site cannot open", async () => {
    answer([HITS.work, HITS.place, hit("place", "state:kl", { subtype: "state" })], { work: 283, place: 2, election: 4 });
    const { results, counts } = await loadSearch("road");
    expect(results).toHaveLength(2);
    expect(counts).toEqual({ person: 0, place: 1, party: 0, promise: 0, project: 283, source: 0 });
  });
});

describe("PIN codes (#112)", () => {
  const GP = "ocd-division/country:in/state:kl/gp:G1";
  const ward = (number: number, name: PinWards["wards"][number]["name"] = null) => ({ id: `${GP}/delimitation:2025/ward:${number}`, name, number });
  const none = { en: "No ward is known for this PIN.", ml: "ഈ പിൻ കോഡിന് വാർഡ് അറിയില്ല." };

  beforeEach(() => {
    vi.resetAllMocks();
    const lb = { id: GP, type: "local_body", slug: "test-grama-panchayat", name: { value: { en: "Test Grama Panchayat" } } };
    api.placeIndex.mockResolvedValue({ byId: new Map([[GP, lb]]) });
    api.sharedPersonSlugs.mockResolvedValue(new Set());
    api.getMapConfig.mockResolvedValue({ pin_search: true });
    answer([]);
  });

  it("lists every ward of the PIN, with its local body, on the results page and in the suggestions", async () => {
    api.getPinWards.mockResolvedValue({ pin: "682011", message: null, wards: [ward(1), ward(2, { en: "Market" })] });
    const { results, counts, message } = await loadSearch("682 011");
    expect(api.getPinWards).toHaveBeenCalledWith("682011");
    expect(results.map((r) => [r.title.en, r.caption.en])).toEqual([["Ward 1", "Test Grama Panchayat"], ["Market", "Test Grama Panchayat"]]);
    expect(results.every((r) => r.href.startsWith("/ward/test-grama-panchayat-"))).toBe(true);
    expect([counts.place, message]).toEqual([2, undefined]);
    expect(await loadSuggestions("682011")).toEqual(results);
    expect(api.search).not.toHaveBeenCalled();
  });

  it("gives the API's message for a PIN with no ward", async () => {
    api.getPinWards.mockResolvedValue({ pin: "699999", message: none, wards: [] });
    expect(await loadSearch("699999")).toMatchObject({ results: [], message: none });
  });

  it("searches as usual while PIN search is off or its state cannot be read", async () => {
    api.getMapConfig.mockResolvedValueOnce({ pin_search: false }).mockRejectedValueOnce(new Error("down"));
    await loadSearch("682011");
    await loadSearch("682011");
    expect(api.search).toHaveBeenCalledTimes(2);
    expect(api.getPinWards).not.toHaveBeenCalled();
  });

  it("asks nothing about PINs for other queries", async () => {
    for (const q of ["kalamassery", "68201", "082011", "6820111"]) await loadSearch(q);
    expect(api.getMapConfig).not.toHaveBeenCalled();
  });

  it("fails, never \"no match\", when the PIN answer fails", async () => {
    api.getPinWards.mockRejectedValue(new Error("down"));
    await expect(loadSearch("682011")).rejects.toThrow("down");
  });
});
