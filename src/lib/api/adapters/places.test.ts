import { describe, expect, it, vi } from "vitest";
import type { Funds, PlaceDetail, Representative } from "../types";

const KOCHI = "ocd-division/country:in/state:kl/mcorp:252220";
const seat = (n: number, en: string) => ({ id: `ocd-division/country:in/state:kl/delimitation:2008/ac:${n}`, name: { en }, number: n, type: "assembly_constituency" });
const rep = (level: string, name: string, forPlace: object): Representative =>
  ({ level, role: level, is_current: true, person: { id: `pap-person:${name}`, name: { en: name }, slug: name.toLowerCase() }, for_place: forPlace, party: null }) as unknown as Representative;

const seats = [seat(80, "Kochi"), seat(81, "Thripunithura"), seat(82, "Ernakulam"), seat(83, "Thrikkakara")];
const detail = {
  id: KOCHI,
  local_body_type: "mcorp",
  name: { value: { en: "Kochi Corporation" } },
  assembly_seats: seats,
  coverage: [],
  representatives: [
    rep("mp", "Hibi Eden", { id: "ocd-division/country:in/state:kl/delimitation:2008/pc:12", name: { en: "Ernakulam" }, type: "lok_sabha_constituency" }),
    ...seats.map((s, i) => rep("mla", ["Mohammed Shiyas", "Deepak Joy", "T. J. Vinod", "Uma Thomas"][i], s)),
  ],
} as unknown as PlaceDetail;

const ALUVA = "ocd-division/country:in/state:kl/delimitation:2008/ac:76";
const aluva = {
  id: ALUVA,
  number: 76,
  name: { value: { en: "Aluva", ml: "ആലുവ" } },
  lok_sabha_seat: null,
  assembly_seats: [],
  coverage: [],
  summary: { work_count: 2, ward_count: 0, local_body_count: 0, local_body_counts: {} },
  representatives: [
    rep("mp", "Benny Behanan", { id: "ocd-division/country:in/state:kl/delimitation:2008/pc:11", name: { en: "Chalakudy" }, type: "lok_sabha_constituency" }),
    rep("mla", "Anwar Sadath", { ...seat(76, "Aluva"), id: ALUVA }),
  ],
} as unknown as PlaceDetail;

const listWorks = vi.hoisted(() => vi.fn());
const getFunds = vi.hoisted(() => vi.fn(async (): Promise<unknown> => ({ positions: [] })));
const WARD = `${KOCHI}/delimitation:2025/ward:1`;
const ward = { id: WARD, name: null, assembly_seats: [], coverage: [], representatives: [] } as unknown as PlaceDetail;

const getWards = vi.hoisted(() => vi.fn(async (): Promise<unknown[]> => []));
vi.mock("../services", () => ({
  findPlaceBySlug: async (slug: string) => (slug === "aluva" ? { id: ALUVA, type: "assembly_constituency" } : { id: KOCHI, type: "local_body" }),
  getPlace: async (id: string) => (id === WARD ? ward : (id === ALUVA ? aluva : detail)),
  findWardBySlug: async () => ({ localBody: detail, ward: { id: WARD, number: 1 } }),
  listChildPlaces: async () => [],
  listWorks,
  getWards,
  getComposition: async () => null,
  getFunds,
  getLoans: async () => ({ loans: [], debt: null }),
  placeIndex: async () => ({ byId: new Map() }),
  sharedPersonSlugs: async () => new Set(),
}));

const { loadPlace, loadWard } = await import("./places");
const { districtOf, officeStart } = await import("./common");
const { placeTrail } = await import("@/components/sections/places/trail");

describe("loadPlace: a local body with two delimitations (#58)", () => {
  it("lists only the newest one's wards, at addresses with its year", async () => {
    getWards.mockResolvedValueOnce([2020, 2025].map((year) => ({ id: `${KOCHI}/delimitation:${year}/ward:1`, number: 1, member: null, party: null })));
    const entry = await loadPlace("kochi-corporation");
    if (entry?.kind !== "corporation") throw new Error("not a corporation");
    expect(entry.place.wards?.rows.map((row) => row.href)).toEqual(["/ward/kochi-corporation-2025-ward-1"]);
  });
});

describe("loadPlace: local body spanning several assembly seats (#68)", () => {
  it("puts the MP and every MLA in the chain, then the body's head slot", async () => {
    const entry = await loadPlace("kochi-corporation");
    if (entry?.kind !== "corporation") throw new Error(`expected a corporation, got ${entry?.kind}`);
    const names = entry.place.chain.map((c) => c.name.en);
    expect(names).toEqual(["Hibi Eden", "Mohammed Shiyas", "Deepak Joy", "T. J. Vinod", "Uma Thomas", "Not added yet"]);
    expect(entry.place.chain[1].label.en).toContain("Kochi");
    expect(entry.place.chain[4].label.en).toContain("Thrikkakara");
  });
});

describe("loadPlace: a local body's Malayalam name (#51)", () => {
  it("shows the English name and says the Malayalam one is missing, until the API has it", async () => {
    const load = async () => {
      const entry = await loadPlace("kochi-corporation");
      if (entry?.kind !== "corporation") throw new Error(`expected a corporation, got ${entry?.kind}`);
      return entry.place;
    };
    expect(await load()).toMatchObject({ name: { ml: "Kochi Corporation" }, nameMlMissing: true });
    detail.name!.value.ml = "API name";
    expect(await load()).toMatchObject({ name: { ml: "API name" }, nameMlMissing: false });
    delete detail.name!.value.ml;
  });
});

describe("loadPlace: fund rows when a fund has several statements (#88)", () => {
  const position = (fund: string, year: number, asOf: string, paise: number, isLatest: boolean) =>
    ({
      id: `${fund}@${year}/${asOf}`,
      financial_year_start: year,
      as_of: asOf,
      is_latest: isLatest,
      fund: { id: fund, group: null, name: { en: fund } },
      allocated_paise: { value: paise, verified: true },
      sanctioned_paise: null,
      released_paise: null,
      spent_paise: null,
    }) as unknown as Funds["positions"][number];

  it("shows each fund's latest statement once, and still every fund of the latest year", async () => {
    getFunds.mockResolvedValueOnce({
      positions: [
        position("Plan fund", 2026, "2026-12-12", 20_000_000, true),
        position("Plan fund", 2026, "2026-12-04", 10_000_000, false),
        position("Finance Commission", 2026, "2026-12-04", 30_000_000, true),
        position("Plan fund", 2025, "2025-12-04", 40_000_000, true),
      ],
    });
    const entry = await loadPlace("kochi-corporation");
    if (entry?.kind !== "corporation") throw new Error(`expected a corporation, got ${entry?.kind}`);
    expect(entry.place.funds.rows.map((r) => r.id)).toEqual(["Plan fund@2026/2026-12-12", "Finance Commission@2026/2026-12-04", "loans"]);
  });
});

describe("loadPlace: the works in an assembly seat (#47)", () => {
  const work = (group: string, proposer: string | null) => ({ fund: { id: group, group, name: {} }, proposed_by: proposer && { id: `pap-person:${proposer}`, name: {} } });
  const card = async () => {
    const entry = await loadPlace("aluva");
    if (entry?.kind !== "assembly") throw new Error(`expected an assembly seat, got ${entry?.kind}`);
    return entry.place.projects;
  };
  const href = "/browse?category=money&place=aluva";

  it("names the MP when every work is theirs, and lists the seat's works, not the MLA's tab", async () => {
    listWorks.mockResolvedValueOnce({ works: [work("mp_fund", "Benny Behanan"), work("mp_fund", null)] });
    expect(await card()).toMatchObject({ title: { en: "MP fund works in Aluva" }, caption: { en: "2 works · MP: Benny Behanan" }, href });
  });

  it("names nobody when the seat also has other works, or the works do not load", async () => {
    const neutral = { title: { en: "Projects in Aluva" }, caption: { en: "2 works" }, href };
    listWorks.mockResolvedValueOnce({ works: [work("mp_fund", "Benny Behanan"), work("mla_fund", null)] });
    expect(await card()).toMatchObject(neutral);
    listWorks.mockResolvedValueOnce({ works: [work("mp_fund", "Benny Behanan"), work("state_budget", "Benny Behanan")] });
    expect(await card()).toMatchObject(neutral);
    listWorks.mockRejectedValueOnce(new Error("The data service could not be reached."));
    expect(await card()).toMatchObject(neutral);
  });
});

describe("the district a place lies in, and an MLA who is not on record (#246)", () => {
  const district = (slug: string, en: string, ml: string) => ({ id: `district:${slug}`, slug, name: { en, ml } });
  const idukki = district("idukki", "Idukki", "ഇടുക്കി");
  const load = async (more: object) => {
    const before = { ...aluva };
    Object.assign(aluva, more);
    listWorks.mockResolvedValueOnce({ works: [] });
    const entry = await loadPlace("aluva").finally(() => Object.assign(aluva, { district: undefined, districts: undefined }, before));
    if (entry?.kind !== "assembly") throw new Error(`expected an assembly seat, got ${entry?.kind}`);
    return entry.place;
  };

  it("shows a seat outside Ernakulam under its own district, and says its MLA is not added", async () => {
    const seat = await load({ district: idukki, districts: [idukki], representatives: aluva.representatives.slice(0, 1) });
    expect(placeTrail("en", "Devikulam", seat.district).map((c) => [c.label, c.href])).toEqual([["Keralam", "/"], ["Idukki", "/district/idukki"], ["Devikulam", undefined]]);
    expect(placeTrail("ml", "ദേവികുളം", seat.district)[1]).toEqual({ label: "ഇടുക്കി", href: "/ml/district/idukki" });
    expect(seat.people.map((p) => p.name.en)).toEqual(["Benny Behanan"]);
    expect(seat.missing?.en).toBe("MLA: Not added yet");
  });

  it("says nothing is missing when the MLA is on record", async () => {
    expect((await load({})).missing).toBeUndefined();
  });

  it("leaves the district out for a seat that spans two, and for an answer without one", () => {
    const spans = { district: null, districts: [district("ernakulam", "Ernakulam", "എറണാകുളം"), idukki] };
    expect(placeTrail("en", "Idukki Lok Sabha", districtOf(spans)).map((c) => c.label)).toEqual(["Keralam", "Idukki Lok Sabha"]);
    expect(districtOf({})).toBeNull();
    expect(districtOf({ district: null, districts: [idukki] })?.name.en).toBe("Idukki");
  });
});

describe("loadWard: the browser title (#62)", () => {
  it("names the local body, with the ward's number, whether or not the ward has a name", async () => {
    expect((await loadWard("kochi-corporation-2025-ward-1"))?.pageTitle.en).toBe("Ward 1, Kochi Corporation");
    ward.name = { value: { en: "FORT KOCHI", ml: "ഫോർട്ട് കൊച്ചി" } } as unknown as PlaceDetail["name"];
    expect((await loadWard("kochi-corporation-2025-ward-1"))?.pageTitle).toEqual({
      en: "FORT KOCHI (Ward 1), Kochi Corporation",
      ml: "ഫോർട്ട് കൊച്ചി (വാർഡ് 1), Kochi Corporation",
    });
  });
});

describe("loadWard: who represents it (#130)", () => {
  it("shows the number above an official name, and only \"Ward\" above a number", async () => {
    expect((await loadWard("kochi-corporation-2025-ward-1"))?.header.eyebrow.en).toBe("Ward 1");
    ward.name = null;
    expect((await loadWard("kochi-corporation-2025-ward-1"))?.header.eyebrow.en).toBe("Ward");
  });

  it("says a ward has two MLAs only when it lies in two Assembly seats", async () => {
    Object.assign(ward, { assembly_seats: [seats[2]], representatives: [rep("mla", "T. J. Vinod", seats[2])] });
    expect(await loadWard("kochi-corporation-2025-ward-1")).toMatchObject({ twoSeats: false });
    Object.assign(ward, { assembly_seats: seats.slice(2), representatives: [rep("mla", "T. J. Vinod", seats[2]), rep("mla", "Uma Thomas", seats[3])] });
    const split = await loadWard("kochi-corporation-2025-ward-1");
    expect(split?.twoSeats).toBe(true);
    expect(split?.people.map((p) => p.name.en)).toEqual(["T. J. Vinod", "Uma Thomas"]);
    expect(split?.missing.map((line) => line.en)).toEqual(["Councillor: Not added yet"]);
    // One MLA for the two seats (the other is vacant): no "two MLAs" note.
    Object.assign(ward, { representatives: [rep("mla", "T. J. Vinod", seats[2])] });
    expect(await loadWard("kochi-corporation-2025-ward-1")).toMatchObject({ twoSeats: false, people: [{ name: { en: "T. J. Vinod" } }] });
    Object.assign(ward, { assembly_seats: [], representatives: [] });
  });

  it.each(["2025", "2025-12"])("keeps the source and the \"?\" of a start date without a full day: %s (#219)", (value) => {
    const start_on = { value, source: "b5979d4e9629", verified: false } as Representative["start_on"];
    for (const term of ["2025-2030", null]) {
      const { text, ...rest } = officeStart({ start_on, term });
      expect(text?.en).toBe("From 2025");
      expect(rest).toEqual({ awaiting: true, source: "b5979d4e9629" });
    }
  });

  it("gives the day someone took office with its source, else the term's years, else nothing", () => {
    const start_on = { value: "2025-12-21", source: "b5979d4e9629", verified: true } as Representative["start_on"];
    expect(officeStart({ start_on, term: "2025-2030" })).toEqual({
      text: { en: "Since 21 Dec 2025", ml: "21 ഡിസം 2025 മുതൽ" },
      awaiting: false,
      source: "b5979d4e9629",
    });
    expect(officeStart({ start_on: null, term: "2025-2030" })).toMatchObject({ text: { en: "Term 2025 to 2030" }, source: null });
    expect(officeStart({ start_on: null, term: null }).text).toBeNull();
  });
});
