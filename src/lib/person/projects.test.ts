import { beforeEach, describe, expect, it, vi } from "vitest";

type FakeWork = { id: string; fund: { group: string }; proposed_by: { id: string } | null; noPlace?: boolean };
/** The fake API: one sitting person, and the works on record, all in their seat but those with no place. */
const fake = vi.hoisted(() => ({ office: {} as { level: string }, works: [] as FakeWork[], fail: "", lists: 0 }));
vi.mock("@/lib/api/services", () => ({
  officeHoldersByKey: async () => [fake.office],
  countWorks: async ({ proposedBy, place, fund }: { proposedBy?: string; place?: string; fund?: string }) => {
    if (fake.fail === "count") throw new Error("The data service could not be reached.");
    return fake.works.filter((w) => (!proposedBy || w.proposed_by?.id === proposedBy) && (!place || !w.noPlace) && (!fund || w.fund.group === fund)).length;
  },
  listWorks: async () => {
    fake.lists++;
    if (fake.fail === "seat") throw new Error("The data service could not be reached.");
    return { works: fake.works.filter((w) => !w.noPlace) };
  },
  listProposedWorks: async (personId: string) => {
    fake.lists++;
    if (fake.fail === "proposed") throw new Error("The data service could not be reached.");
    return fake.works.filter((w) => w.proposed_by?.id === personId);
  },
  getPerson: async () => ({ name: {}, offices: [], affidavits: [], coverage: {}, sources: [], manifestos: [] }),
  getPlace: async () => ({ representatives: [], coverage: [], summary: { work_count: 99, local_body_count: 0 } }),
  listManifestos: async () => [],
  listPeople: async () => [],
  listChildPlaces: async () => [],
  placeIndex: async () => ({ byId: new Map() }),
}));
vi.mock("@/lib/party/page", () => ({ partySlugs: async () => new Map() }));

const { loadPersonOverview } = await import("./person");
const { loadPersonProjects } = await import("./projects");

const MLA = "pap-person:anwar-sadath";
const MP = "pap-person:benny-behanan";
const sitting = (level: "mla" | "mp", id: string) => ({
  level,
  role: level,
  is_current: true,
  person: { id, name: { en: id } },
  place: { id: level === "mla" ? "ac:76" : "pc:11", name: { en: "Seat" }, type: "assembly_constituency" },
  party: null,
  term: null,
  start_on: null,
  end_on: null,
});
const work = (id: string, group: string, proposer: string | null) => ({
  id,
  title: null,
  status: "no_record",
  fund: { id: group, group, name: { en: group } },
  proposed_by: proposer ? { id: proposer, name: { en: proposer } } : null,
  sanctioned_paise: null,
});

/** The rows of the Projects tab and the number on it. */
async function tab() {
  const [projects, person] = await Promise.all([loadPersonProjects("x"), loadPersonOverview("x")]);
  return { ids: projects.map((p) => p.id), count: person?.projectCount };
}

beforeEach(() => {
  fake.fail = "";
  fake.lists = 0;
  // An MLA's seat as the API has it, and works no record has yet: proposed by the MLA, and paid from the MLA fund.
  fake.works = [
    work("mp-named", "mp_fund", MP),
    work("mp-unnamed", "mp_fund", null),
    work("mla-proposed", "state_budget", MLA),
    work("mla-unnamed", "mla_fund", null),
    work("mla-fund-of-another", "mla_fund", "pap-person:former-mla"),
  ];
});

describe("whose works a Projects tab lists and counts (#47)", () => {
  it("an MLA's: those they proposed, or their fund paid for when nobody is named; never the MP's", async () => {
    fake.office = sitting("mla", MLA);
    expect(await tab()).toEqual({ ids: ["mla-proposed", "mla-unnamed"], count: 2 });
  });

  it("an MP's: the same rule with the MP fund", async () => {
    fake.office = sitting("mp", MP);
    expect(await tab()).toEqual({ ids: ["mp-named", "mp-unnamed"], count: 2 });
  });

  it("an MP's: not a work they proposed from another fund, as the tab lists MP fund works only", async () => {
    fake.office = sitting("mp", MP);
    fake.works = [work("mp-named", "mp_fund", MP), work("mp-other-fund", "state_budget", MP)];
    expect(await tab()).toEqual({ ids: ["mp-named"], count: 1 });
  });

  it("is empty, with no number, when every work in the seat is the MP's", async () => {
    fake.office = sitting("mla", MLA);
    fake.works = [work("mp-named", "mp_fund", MP)];
    expect(await tab()).toEqual({ ids: [], count: null });
  });

  it("a work they proposed that has no place on record, and each work once (#192)", async () => {
    fake.works.push({ ...work("mp-no-place", "mp_fund", MP), noPlace: true }, { ...work("mla-no-place", "state_budget", MLA), noPlace: true });
    fake.office = sitting("mp", MP);
    expect(await tab()).toEqual({ ids: ["mp-named", "mp-no-place", "mp-unnamed"], count: 3 });
    fake.office = sitting("mla", MLA);
    expect(await tab()).toEqual({ ids: ["mla-proposed", "mla-no-place", "mla-unnamed"], count: 3 });
  });

  it("the number downloads no list when every work of their fund in the seat names them (#227)", async () => {
    fake.office = sitting("mp", MP);
    fake.works = [work("mp-named", "mp_fund", MP), work("mp-other-fund", "state_budget", MP), { ...work("mp-no-place", "mp_fund", MP), noPlace: true }];
    expect((await loadPersonOverview("x"))?.projectCount).toBe(2);
    expect(fake.lists).toBe(0);
    // The tab reads the works they proposed, and not the seat's.
    expect((await loadPersonProjects("x")).map((p) => p.id)).toEqual(["mp-named", "mp-no-place"]);
    expect(fake.lists).toBe(1);
  });

  it.each(["seat", "proposed", "count"])("a failed load (%s) fails the tab, but only hides the number on the person's other pages", async (list) => {
    fake.office = sitting("mla", MLA);
    fake.fail = list;
    await expect(loadPersonProjects("x")).rejects.toThrow();
    expect((await loadPersonOverview("x"))?.projectCount).toBeNull();
  });
});
