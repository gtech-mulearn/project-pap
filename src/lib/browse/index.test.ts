import { beforeEach, describe, expect, it, vi } from "vitest";
import * as services from "@/lib/api/services";
import type { ManifestoDetailApi, PartyListItem, PersonListItem, PlaceListItem, Work } from "@/lib/api/types";
import { browseHref, loadBrowsePage, readCategory, topicCounts, workItem } from ".";

vi.mock("@/lib/api/services");

const inc = { id: "pap-party:in/inc", kind: "party", slug: "inc", name: { en: "Congress" }, short_name: { en: "INC" }, seats: { mp: 1 } } as PartyListItem;
const udf = { id: "pap-front:in/udf", kind: "front", slug: "udf", name: { en: "United Front" }, short_name: { en: "UDF" }, seats: {} } as PartyListItem;
const seat = { id: "pc:12", type: "lok_sabha_constituency", slug: "ernakulam", name: { value: { en: "Ernakulam" } } } as unknown as PlaceListItem;
const holder = {
  level: "mp",
  role: "mp",
  is_current: false,
  term: "2019",
  end_on: null,
  start_on: null,
  party: { value: { id: inc.id }, source: "7b3f1e43a0d7", verified: true },
  person: { id: "pap-person:1", slug: "hibi-eden", name: { en: "Hibi Eden" } },
  place: { id: seat.id, type: seat.type, name: { en: "Ernakulam" }, number: 12 },
} as unknown as PersonListItem;
const manifesto = (id: string, issuer: PartyListItem, year: number, topics: Record<string, number>) =>
  ({
    id,
    issuer: { id: issuer.id, name: issuer.short_name },
    election: { year },
    topics: Object.entries(topics).map(([code, count]) => ({ code, count, label: null })),
  }) as unknown as ManifestoDetailApi;
const manifestos = [manifesto("m1", inc, 2024, { roads: 1, health: 2 }), manifesto("m2", udf, 2026, { roads: 25 })];

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(services.placeIndex).mockResolvedValue({ lokSabha: [seat], assembly: [], localBodies: [], byId: new Map() });
  vi.mocked(services.listParties).mockResolvedValue([inc, udf]);
  vi.mocked(services.listElections).mockResolvedValue([{ id: "e", year: 2019 }]);
  vi.mocked(services.sharedPersonSlugs).mockResolvedValue(new Set());
  vi.mocked(services.getPeoplePage).mockResolvedValue({ data: [holder], meta: { lang: "en", total: 45 } } as never);
  vi.mocked(services.listManifestos).mockResolvedValue(manifestos);
  vi.mocked(services.getManifesto).mockImplementation(async (id) => manifestos.find((m) => m.id === id) ?? null);
  vi.mocked(services.listTopicPromises).mockImplementation(async (id, topic) =>
    Array.from({ length: manifestos.find((m) => m.id === id)!.topics.find((x) => x.code === topic)?.count ?? 0 }, (_, i) => ({
      id: `${id}#${i}`,
      text: { value: { en: "A promise" }, source: "974ac9c67aca", verified: true },
      status: "no_record",
    })) as never,
  );
});

describe("loadBrowsePage", () => {
  it("turns the address's slugs into the API's people filters and pages", async () => {
    const browse = await loadBrowsePage({ place: "ernakulam-lok-sabha", party: "inc", year: "2019", page: "3" });
    expect(services.getPeoplePage).toHaveBeenCalledWith(seat.id, inc.id, "2019", 20, 40);
    expect(browse).toMatchObject({ category: "people", total: 45, page: 3, pages: 3 });
    expect(browse.rows[0]).toMatchObject({
      former: true,
      source: "7b3f1e43a0d7",
      person: { href: "/candidate/pap-person:1", role: { en: "MP, Ernakulam · Term 2019–2024" } },
    });
    expect(browseHref(browse, 2)).toBe("/browse?category=people&place=ernakulam-lok-sabha&party=inc&year=2019&page=2");
  });

  it("drops a filter value that is not an option, and a page that is not a number", async () => {
    const browse = await loadBrowsePage({ place: "atlantis", party: "udf", year: "1066", page: "-1" });
    expect(services.getPeoplePage).toHaveBeenCalledWith(undefined, "", "", 20, 0);
    expect(browseHref(browse)).toBe("/browse?category=people");
  });

  it("lists parties in the API's order, whatever their seats", async () => {
    const { rows } = await loadBrowsePage({ category: "parties" });
    expect(rows.map((row) => "link" in row && [row.link.title.en, row.link.caption.en])).toEqual([
      ["INC · Congress", "MPs: 1"],
      ["UDF · United Front", "No seats on record now"],
    ]);
  });

  it("counts topics over the manifestos that match, and pages one topic's promises, newest election first", async () => {
    const list = await loadBrowsePage({ category: "topics", party: "inc" });
    expect(list.rows.map((row) => "link" in row && row.link.href)).toEqual([
      "/browse?category=topics&topic=health&party=inc",
      "/browse?category=topics&topic=roads&party=inc",
    ]);
    const roads = await loadBrowsePage({ category: "topics", topic: "roads", page: "2" });
    expect(roads).toMatchObject({ total: 26, pages: 2 });
    expect(roads.rows.map((row) => "link" in row && row.link.caption.en.slice(0, 10))).toEqual([...Array(5).fill("UDF · 2026"), "INC · 2024"]);
    expect(roads.rows[0]).toMatchObject({ link: { href: "/source/974ac9c67aca" } });
  });
});

it("falls back to people for an unknown category", () => {
  expect(readCategory({ category: "scores" })).toBe("people");
  expect(readCategory({ category: ["money", "people"] })).toBe("money");
});

it("adds up a topic over manifestos and names it in Malayalam", () => {
  expect(topicCounts(manifestos).map(({ code, count, label }) => [code, count, label.ml])).toEqual([
    ["health", 2, "ആരോഗ്യം"],
    ["roads", 26, "റോഡുകൾ"],
  ]);
});

it("says a work's amount or year is missing instead of showing zero", () => {
  const work = { id: "w", title: null, status: "no_record", fund: null, sanctioned_paise: null, financial_year_start: null } as unknown as Work;
  expect(workItem(work)).toMatchObject({ link: { caption: { en: "No official record yet · Sanctioned: Not added yet · Year not on record" } } });
  expect(workItem({ ...work, sanctioned_paise: 0, financial_year_start: 2024 })).toMatchObject({
    link: { caption: { en: "No official record yet · Sanctioned: ₹0 · 2024-25" } },
  });
});
