import { describe, expect, it, vi } from "vitest";
import type { ManifestoApi, PersonManifestoApi, PromiseApi } from "@/lib/api/types";
import { NO_FILTERS, readPromiseFilters } from "./promise-filters";

/** Three manifestos: two for the 2026 term (15 and 30 promises), one for 2021. */
const rows = (manifesto: string, statuses: string[]) =>
  statuses.map((status, i) => ({ id: `${manifesto}#${i}`, status, evidence_count: 0, text: null, topic: null }) as unknown as PromiseApi);
/** Every third promise of B is on health; its first two name the seat (a list row of the API does not say so). */
const onHealth = (id: string) => /B#\d+$/.test(id) && Number(id.split("#")[1]) % 3 === 0;
const inSeat = (id: string) => /B#[01]$/.test(id);
const store: Record<string, PromiseApi[]> = {
  "pap-manifesto:A": rows("pap-manifesto:A", Array(15).fill("no_record")),
  "pap-manifesto:B": rows("pap-manifesto:B", [...Array(20).fill("no_record"), ...Array(10).fill("completed")]),
  "pap-manifesto:C": rows("pap-manifesto:C", Array(5).fill("no_record")),
};
const manifestos = [
  { id: "pap-manifesto:A", election: { year: 2026 } },
  { id: "pap-manifesto:B", election: { year: 2026 } },
  { id: "pap-manifesto:C", election: { year: 2021 } },
];

const calls = vi.hoisted(() => ({ pages: 0, people: 0, seatCheckFails: false }));
vi.mock("@/lib/api/services", async (original) => ({
  ...(await original<typeof import("@/lib/api/services")>()),
  officeHoldersByKey: async () => (calls.people++, [{ level: "mla", is_current: true, person: { id: "pap-person:1" }, place: { id: "ocd-division/country:in/state:kl/delimitation:2008/ac:78", name: { en: "Paravur" } } }]),
  getPerson: async () => ({ id: "pap-person:1", elections: [] }),
  listManifestos: async () => manifestos,
  getManifesto: async (id: string) => ({
    topics: id === "pap-manifesto:B" ? [{ code: "health", count: 10, label: { en: "Health", ml: "ആരോഗ്യം" } }] : [{ code: "roads", count: 5, label: null }],
  }),
  getPromisePage: async (manifesto: string, status: string | undefined, limit: number, offset: number, topic?: string, place?: string) => {
    calls.pages++;
    if (calls.seatCheckFails && place && limit === 1 && !topic) throw new Error("Too many requests");
    const all = store[manifesto].filter((row) => (!topic || (topic === "health" && onHealth(row.id))) && (!place || inSeat(row.id)));
    const status_counts: Record<string, number> = {};
    for (const row of all) status_counts[row.status] = (status_counts[row.status] ?? 0) + 1;
    const filtered = status ? all.filter((row) => row.status === status) : all;
    return { data: filtered.slice(offset, offset + limit), meta: { total: filtered.length, status_counts } };
  },
}));
vi.mock("@/lib/api/adapters/common", async (original) => ({
  ...(await original<typeof import("@/lib/api/adapters/common")>()),
  theirManifestos: (_: unknown, all: typeof manifestos) => all,
}));

const { frontOf, loadPersonPromisePage, loadPromiseSlice, toPersonPromise } = await import("./promises");
const { fetchPersonPromisePage } = await import("./actions");

const manifesto = (via: PersonManifestoApi["via"], issuer: string, frontShort?: string): PersonManifestoApi =>
  ({
    id: `m-${issuer}`,
    issuer: { id: issuer, name: { en: issuer.split("/").pop()!.toUpperCase() }, kind: via === "front" ? "front" : "party" },
    election: { id: "ac-2026", name: { en: "Kerala Assembly 2026" }, year: 2026 },
    via,
    through_party: via === "own" ? null : { id: "pap-party:in/inc", name: { en: "Indian National Congress" }, short_name: { en: "INC" } },
    through_front: via === "front" ? { id: issuer, name: { en: "United Democratic Front" }, short_name: frontShort ? { en: frontShort } : null } : null,
  }) as unknown as PersonManifestoApi;

describe("frontOf", () => {
  it("names the front for a manifesto the person stood on through their front (#38)", () => {
    expect(frontOf(manifesto("front", "pap-front:in/udf", "UDF"))).toEqual({ en: "UDF" });
    // No short name: the front's name, as the API gives it.
    expect(frontOf(manifesto("front", "pap-front:in/udf"))).toEqual({ en: "United Democratic Front" });
  });

  it("names the party for a manifesto the person stood on through their party", () => {
    expect(frontOf(manifesto("party", "pap-party:in/inc"))).toEqual({ en: "INC" });
  });

  it("is null for their own manifesto, and for a plain list item", () => {
    expect(frontOf(manifesto("own", "pap-person:x"))).toBeNull();
    expect(frontOf({ issuer: { id: "pap-front:in/udf", name: { en: "UDF" }, kind: "front" } } as unknown as ManifestoApi)).toBeNull();
  });
});

describe("toPersonPromise", () => {
  const row = { id: "p1", text: null, topic: null, status: "no_record", evidence_count: 0 } as unknown as PromiseApi;

  it("carries the front only for a front's promise", () => {
    expect(toPersonPromise(row, 2026, { en: "UDF" }).front).toEqual({ en: "UDF" });
    expect("front" in toPersonPromise(row, 2026)).toBe(false);
  });
});

describe("loadPersonPromisePage", () => {
  it("pages the newest term across its two manifestos, with the API's counts", async () => {
    const first = await loadPersonPromisePage("x");
    expect(first.years).toEqual([2026, 2021]);
    expect(first.year).toBe(2026);
    expect(first.counts).toEqual({ no_record: 35, completed: 10 });
    expect(first.items.map((p) => p.id)).toEqual([...store["pap-manifesto:A"].map((r) => r.id), ...store["pap-manifesto:B"].slice(0, 10).map((r) => r.id)]);
    expect(first.nextOffset).toBe(25);

    const second = await loadPersonPromisePage("x", NO_FILTERS, 25);
    expect(second.items.map((p) => p.id)).toEqual(store["pap-manifesto:B"].slice(10).map((r) => r.id));
    expect(second.nextOffset).toBeNull();
  });

  it("filters by status on the API and keeps the counts of every status", async () => {
    const done = await loadPersonPromisePage("x", { ...NO_FILTERS, year: 2026, status: "completed" });
    expect(done.items).toHaveLength(10);
    expect(done.items.every((p) => p.status === "completed")).toBe(true);
    expect(done.counts).toEqual({ no_record: 35, completed: 10 });
    expect(done.nextOffset).toBeNull();
  });

  it("reads a past term on its own", async () => {
    const past = await loadPersonPromisePage("x", { ...NO_FILTERS, year: 2021 });
    expect(past.items.map((p) => p.year)).toEqual(Array(5).fill(2021));
    expect(past.counts).toEqual({ no_record: 5 });
  });

  it("Show more sends the term back and reads one page, not the person again", async () => {
    const first = await loadPersonPromisePage("x");
    calls.pages = 0;
    calls.people = 0;
    const next = await fetchPersonPromisePage("x", { ...NO_FILTERS, year: 2026 }, 25, first.term);
    expect(next.items.map((p) => p.id)).toEqual(store["pap-manifesto:B"].slice(10).map((r) => r.id));
    expect(next.nextOffset).toBeNull();
    expect(calls).toMatchObject({ pages: 1, people: 0 });
  });

  it("ignores a term that is not a few manifesto IDs with counts, and reads the person instead", async () => {
    calls.people = 0;
    const page = await fetchPersonPromisePage("x", { ...NO_FILTERS, year: 2026 }, 25, [{ id: "https://evil.example", year: 2026, counts: {} }]);
    expect(calls.people).toBe(1);
    expect(page.items).toHaveLength(20);
  });

  it("accepts a term whose front is missing, null or a short name per language", async () => {
    calls.people = 0;
    for (const front of [undefined, null, { en: "INC" }, { en: "x".repeat(100), ml: "ഐ.എൻ.സി" }]) {
      const term = [{ id: "pap-manifesto:B", year: 2026, counts: { no_record: 20, completed: 10 }, front }];
      const page = await fetchPersonPromisePage("x", { ...NO_FILTERS, year: 2026 }, 25, term);
      expect(page.items.map((p) => p.front ?? null)).toEqual(Array(5).fill(front ?? null));
    }
    expect(calls.people).toBe(0);
  });

  it.each([
    ["a number", 7],
    ["a string", "INC"],
    ["an array", ["INC"]],
    ["a nested object", { en: { name: "INC" } }],
    ["a name of 101 characters", { en: "x".repeat(101) }],
    ["a key that is not a language", { english: "INC" }],
  ])("ignores a term whose front is %s, and reads the person instead", async (_, front) => {
    calls.people = 0;
    const term = [{ id: "pap-manifesto:B", year: 2026, counts: { no_record: 20, completed: 10 }, front }];
    const page = await fetchPersonPromisePage("x", { ...NO_FILTERS, year: 2026 }, 25, term);
    expect(calls.people).toBe(1);
    expect(page.items.some((p) => p.front)).toBe(false);
  });

  it("labels each promise by its own manifesto, on every page (#38)", async () => {
    const term = [
      { id: "pap-manifesto:A", year: 2026, counts: { no_record: 15 }, front: { en: "INC" } },
      { id: "pap-manifesto:B", year: 2026, counts: { no_record: 20, completed: 10 }, front: null },
    ];
    const first = await loadPromiseSlice(term, null, 0);
    expect(first.items.slice(0, 15).every((p) => p.front?.en === "INC")).toBe(true);
    expect(first.items.slice(15).some((p) => p.front)).toBe(false);
    const next = await fetchPersonPromisePage("x", { ...NO_FILTERS, year: 2026 }, 10, term);
    expect(next.items.filter((p) => p.front?.en === "INC")).toHaveLength(5);
  });

  it("names whose manifesto each of the term's is (#38)", async () => {
    const [own] = manifestos.splice(2, 1, { ...manifesto("party", "pap-party:in/inc"), id: "pap-manifesto:C", election: { year: 2021 } });
    const past = await loadPersonPromisePage("x", { ...NO_FILTERS, year: 2021 });
    manifestos.splice(2, 1, own);
    expect(past.term.map((m) => m.front)).toEqual([{ en: "INC" }]);
    expect(past.items.every((p) => p.front?.en === "INC")).toBe(true);
  });

  it("lists the term's topics, and narrows counts and pages to one (#133)", async () => {
    const health = await loadPersonPromisePage("x", { ...NO_FILTERS, topic: "health" });
    expect(health.topics.map((t) => t.code)).toEqual(["health", "roads"]);
    expect(health.counts).toEqual({ no_record: 7, completed: 3 });
    expect(health.items).toHaveLength(10);
    expect(health.nextOffset).toBeNull();

    const done = await loadPersonPromisePage("x", { ...NO_FILTERS, topic: "health", status: "completed" });
    expect(done.items).toHaveLength(3);
    expect(done.counts).toEqual({ no_record: 7, completed: 3 });
  });

  it("Show more keeps the topic (#133)", async () => {
    const { term } = await loadPersonPromisePage("x", { ...NO_FILTERS, topic: "health" });
    calls.people = 0;
    const next = await fetchPersonPromisePage("x", { ...NO_FILTERS, topic: "health" }, 4, term);
    expect(next.items.map((p) => p.id)).toEqual([12, 15, 18, 21, 24, 27].map((n) => `pap-manifesto:B#${n}`));
    expect(calls.people).toBe(0);
  });

  it("offers the seat only when promises of the term name it, and filters by it (#133)", async () => {
    expect((await loadPersonPromisePage("x")).place).toEqual({ code: "ac-78", name: { en: "Paravur" } });
    expect((await loadPersonPromisePage("x", { ...NO_FILTERS, year: 2021 })).place).toBeNull();
    const seat = await loadPersonPromisePage("x", { ...NO_FILTERS, place: "ac-78" });
    expect(seat.items.map((p) => p.id)).toEqual(["pap-manifesto:B#0", "pap-manifesto:B#1"]);
  });

  it("still shows the promises, without the place filter, when only the seat check fails (#133)", async () => {
    calls.seatCheckFails = true;
    try {
      const page = await loadPersonPromisePage("x");
      expect(page.items).toHaveLength(25);
      expect(page.place).toBeNull();
      // A seat already chosen stays on offer, so the reader sees what narrows the list and can undo it.
      const chosen = await loadPersonPromisePage("x", { ...NO_FILTERS, topic: "health", place: "ac-78" });
      expect(chosen.place?.code).toBe("ac-78");
      expect(chosen.items.map((p) => p.id)).toEqual(["pap-manifesto:B#0"]);
    } finally {
      calls.seatCheckFails = false;
    }
  });

  it("shows the newest term for a year with no manifesto (#133)", async () => {
    expect((await loadPersonPromisePage("x", { ...NO_FILTERS, year: 1999 })).year).toBe(2026);
  });

  it.each([{ topic: "a&b" }, { place: "https://evil.example" }])("reads the person instead when a sent term holds %o", async (bad) => {
    calls.people = 0;
    await fetchPersonPromisePage("x", NO_FILTERS, 25, [{ id: "pap-manifesto:B", year: 2026, counts: { no_record: 30 }, ...bad }]);
    expect(calls.people).toBe(1);
  });
});

describe("readPromiseFilters (#133)", () => {
  it("reads an address", () => {
    expect(readPromiseFilters({ year: "2024", topic: "health", place: "pc-12", status: "no_record", other: "x" })).toEqual({
      year: 2024,
      topic: "health",
      place: "pc-12",
      status: "no_record",
    });
  });

  it.each([[undefined], [null], ["x"], [{ year: "20x4", topic: "a/b", place: ["pc-12"], status: "kept" }], [{ status: "toString" }]])(
    "drops what is not a filter: %o",
    (raw) => expect(readPromiseFilters(raw)).toEqual(NO_FILTERS),
  );
});
