import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SearchHit } from "../types";

const api = vi.hoisted(() => ({ search: vi.fn(), listParties: vi.fn(), placeIndex: vi.fn(), sharedPersonSlugs: vi.fn() }));
vi.mock("../services", async (original) => ({ ...(await original<object>()), ...api }));

const { loadSearch } = await import("./search");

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
      place: "/places/thrikkakara",
      party: "/party/udf",
      promise: `/promise/${encodeURIComponent(PROMISE)}`,
      project: "/projects/pap-work%3Akl%2F1",
      source: "/source/f5e7006976f1",
    });
    expect(counts).toEqual({ person: 1, place: 1, party: 1, promise: 1, project: 1, source: 1 });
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
