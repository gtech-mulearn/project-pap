import { describe, expect, it, vi } from "vitest";
import { liveCopy } from "@/data/live-copy";
import type { Office, PersonDetail } from "../types";

let person: PersonDetail;

vi.mock("../services", () => ({
  getPerson: async () => person,
  getPlace: async () => null,
  getRepresentatives: async () => [],
  getSourceRecord: async () => null,
  placeIndex: async () => ({ byId: new Map() }),
}));

const { loadPerson } = await import("./person");

const fact = <T,>(value: T) => ({ value, verified: true, claim_id: "c1", source: "abc123def456", source_url: null });

/** An MP or MLA office as GET /people/{id} sends it. */
const office = (more: { level?: string; term?: string | null; start?: string; end?: string; now?: boolean }) =>
  ({
    level: more.level ?? "mla",
    role: more.level ?? "mla",
    place: { id: "ac:83", name: { en: "Thrikkakara" }, number: 83, type: "assembly_constituency" },
    committee: null,
    party: null,
    portfolio: null,
    start_on: more.start ? fact(more.start) : null,
    end_on: more.end ?? null,
    is_current: more.now ?? false,
    term: more.term === undefined ? "2021" : more.term,
  }) as unknown as Office;

async function load(offices: Office[], elections: unknown[] = []) {
  person = { id: "pap-person:1", slug: "a", name: { en: fact("A") }, offices, elections, affidavits: [], manifestos: [], coverage: {} } as unknown as PersonDetail;
  return (await loadPerson("pap-person:1"))!;
}

describe("loadPerson: the term of a past office", () => {
  it.each([
    ["ended with the House", { level: "mp", term: "2019", start: "2019-05-25", end: "2024-06-05" }, "2019 to 2024", "2019 മുതൽ 2024 വരെ"],
    ["by-election winner", { start: "2022-06-15", end: "2026-05-06" }, "2022 to 2026", "2022 മുതൽ 2026 വരെ"],
    ["ended in the year it began", { start: "2021-05-03", end: "2021-12-22" }, "2021", "2021"],
    ["no end date", { start: "2021-05-03" }, "2021", "2021"],
    ["no dates at all", {}, "2021", "2021"],
    ["a council term, from the API", { level: "ward_member", term: "2020-2025" }, "2020 to 2025", "2020 മുതൽ 2025 വരെ"],
  ])("%s", async (_, row, en, ml) => {
    const view = await load([office(row)]);
    expect(view.term).toEqual({ en, ml });
    expect(view.offices[0].caption.en.split(" · ")).toContain(en);
    expect(view.offices[0].caption.ml.split(" · ")).toContain(ml);
    expect(view.offices[0].label.en).toBe("Past");
    expect(view.role.en).toMatch(/^Former /);
    expect(JSON.stringify([view.term, view.offices])).not.toMatch(/Since|From /);
  });

  it("says since when for an office still held, with no end year", async () => {
    const view = await load([office({ level: "mla", term: "2026", start: "2026-05-05", now: true })]);
    expect(view.term).toEqual({ en: "Since 5 May 2026", ml: "5 മേയ് 2026 മുതൽ" });
  });

  it("marks an office whose start date no second person has checked, and no other", async () => {
    const past = office({ start: "2021-05-03", end: "2026-05-06" });
    const unchecked = { ...past, start_on: { ...past.start_on!, verified: false } };
    expect(await load([past])).toMatchObject({ termAwaiting: false, offices: [{ awaiting: false }] });
    expect(await load([unchecked])).toMatchObject({ termAwaiting: true, offices: [{ awaiting: true }] });
  });

  it("gives a losing candidate the election only, and no term", async () => {
    const view = await load([], [
      { contest_id: "c", election: { id: "e", name: { en: "Lok Sabha 2024" }, year: 2024 }, seat: { id: "pc:12", name: { en: "Ernakulam" }, number: 12, type: "pc" }, party: null, votes: null, vote_share_pct: null, position: 2, declared_winner: false },
    ]);
    expect(view.term).toEqual(liveCopy.person.notInOffice);
    expect(view.offices).toEqual([]);
    expect(view.elections[0].title.en).toBe("Lok Sabha 2024");
    expect(JSON.stringify([view.role, view.term, view.elections])).not.toMatch(/2029|Since|From|Term/);
  });
});

describe("election texts name the election year only", () => {
  const { name, showing, chainMp, roleInTerm } = liveCopy.election;
  it("in English and Malayalam", () => {
    const election = name("lok_sabha", 2019);
    expect(roleInTerm(liveCopy.roles.mp, 2019)).toEqual({ en: "MP 2019", ml: "എം.പി 2019" });
    expect(showing(election)).toEqual({
      en: "Showing Lok Sabha election 2019. Not the current representatives.",
      ml: "ലോക്സഭാ തിരഞ്ഞെടുപ്പ് 2019 ആണ് കാണിക്കുന്നത്. നിലവിലെ പ്രതിനിധികളല്ല.",
    });
    expect(chainMp(election)).toEqual({
      en: "MP from Lok Sabha election 2019. Not the current MP.",
      ml: "ലോക്സഭാ തിരഞ്ഞെടുപ്പ് 2019-ലെ എം.പി. നിലവിലെ എം.പി അല്ല.",
    });
  });
});
