import { describe, expect, it, vi } from "vitest";
import type { PromiseApi } from "@/lib/api/types";

/** Three manifestos: two for the 2026 term (30 and 40 promises), one for 2021. */
const rows = (manifesto: string, statuses: string[]) =>
  statuses.map((status, i) => ({ id: `${manifesto}#${i}`, status, evidence_count: 0, text: null, topic: null }) as unknown as PromiseApi);
const store: Record<string, PromiseApi[]> = {
  "pap-manifesto:A": rows("pap-manifesto:A", Array(30).fill("no_record")),
  "pap-manifesto:B": rows("pap-manifesto:B", [...Array(30).fill("no_record"), ...Array(10).fill("completed")]),
  "pap-manifesto:C": rows("pap-manifesto:C", Array(5).fill("no_record")),
};
const manifestos = [
  { id: "pap-manifesto:A", election: { year: 2026 } },
  { id: "pap-manifesto:B", election: { year: 2026 } },
  { id: "pap-manifesto:C", election: { year: 2021 } },
];

const calls = vi.hoisted(() => ({ pages: 0, people: 0 }));
vi.mock("@/lib/api/services", async (original) => ({
  ...(await original<typeof import("@/lib/api/services")>()),
  officeHoldersByKey: async () => (calls.people++, [{ level: "mla", is_current: true, person: { id: "pap-person:1" }, place: { id: "ac" } }]),
  getPerson: async () => ({ id: "pap-person:1", elections: [] }),
  listManifestos: async () => manifestos,
  getPromisePage: async (manifesto: string, status: string | undefined, limit: number, offset: number) => {
    calls.pages++;
    const all = store[manifesto];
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

const { loadPersonPromisePage } = await import("./promises");
const { fetchPersonPromisePage } = await import("./actions");

describe("loadPersonPromisePage", () => {
  it("pages the newest term across its two manifestos, with the API's counts", async () => {
    const first = await loadPersonPromisePage("x");
    expect(first.years).toEqual([2026, 2021]);
    expect(first.year).toBe(2026);
    expect(first.counts).toEqual({ no_record: 60, completed: 10 });
    expect(first.items.map((p) => p.id)).toEqual([...store["pap-manifesto:A"].map((r) => r.id), ...store["pap-manifesto:B"].slice(0, 20).map((r) => r.id)]);
    expect(first.nextOffset).toBe(50);

    const second = await loadPersonPromisePage("x", null, null, 50);
    expect(second.items.map((p) => p.id)).toEqual(store["pap-manifesto:B"].slice(20).map((r) => r.id));
    expect(second.nextOffset).toBeNull();
  });

  it("filters by status on the API and keeps the counts of every status", async () => {
    const done = await loadPersonPromisePage("x", 2026, "completed");
    expect(done.items).toHaveLength(10);
    expect(done.items.every((p) => p.status === "completed")).toBe(true);
    expect(done.counts).toEqual({ no_record: 60, completed: 10 });
    expect(done.nextOffset).toBeNull();
  });

  it("reads a past term on its own", async () => {
    const past = await loadPersonPromisePage("x", 2021);
    expect(past.items.map((p) => p.year)).toEqual(Array(5).fill(2021));
    expect(past.counts).toEqual({ no_record: 5 });
  });

  it("Show more sends the term back and reads one page, not the person again", async () => {
    const first = await loadPersonPromisePage("x");
    calls.pages = 0;
    calls.people = 0;
    const next = await fetchPersonPromisePage("x", 2026, null, 50, first.term);
    expect(next.items.map((p) => p.id)).toEqual(store["pap-manifesto:B"].slice(20).map((r) => r.id));
    expect(next.nextOffset).toBeNull();
    expect(calls).toEqual({ pages: 1, people: 0 });
  });

  it("ignores a term that is not a few manifesto IDs with counts, and reads the person instead", async () => {
    calls.people = 0;
    const page = await fetchPersonPromisePage("x", 2026, null, 50, [{ id: "https://evil.example", year: 2026, counts: {} }]);
    expect(calls.people).toBe(1);
    expect(page.items).toHaveLength(20);
  });
});
