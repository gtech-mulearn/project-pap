import { beforeEach, describe, expect, it, vi } from "vitest";
import * as services from "@/lib/api/services";
import type { ContestDetail } from "@/lib/api/types";
import { loadContest, loadResultsPage } from ".";

vi.mock("@/lib/api/services");

const fact = <T,>(value: T, source = "2caa67bcfed6") => ({ value, source, verified: true });
const candidate = (n: number, position: number | null, declared_winner: unknown) => ({
  candidacy_id: `c${n}`,
  person: { id: `pap-person:${n}`, name: { en: `Person ${n}` } },
  party: fact({ id: null, independent: true }),
  votes: position === null ? null : fact(1000 - position),
  vote_share_pct: position === null ? null : 10,
  position,
  declared_winner,
});
const contest = (over: object = {}, seat = "ac:78", year = 2026) =>
  ({
    id: `pap-contest:kl/${year}#${seat}`,
    election: { id: `e${year}`, name: { en: `Assembly ${year}` }, year, count_on: "2026-05-04" },
    seat: { id: seat, name: { en: seat }, number: 78, type: "ac" },
    electors: fact(180412),
    votes_polled: null,
    valid_votes: null,
    valid_votes_calculated: 146684,
    nota_votes: fact(0),
    rejected_votes: null,
    tendered_votes: null,
    turnout_pct: 81.94,
    margin_votes: 28434,
    margin_pct_points: 19.27,
    candidates: [candidate(1, 1, fact(true, "3f65debe155a")), candidate(2, 2, { value: false })],
    ...over,
  }) as unknown as ContestDetail;

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(services.listPlaces).mockRejectedValue(new Error("down")); // only the seat's link needs it
});

describe("loadContest", () => {
  const load = async (over?: object) => {
    vi.mocked(services.getContest).mockResolvedValue(contest(over));
    return (await loadContest("x"))!;
  };
  const figure = (view: Awaited<ReturnType<typeof load>>, label: string) => view.figures.find((f) => f.label.en === label)?.value.en;

  it("marks the recorded winner with the result's own source", async () => {
    const view = await load();
    expect(view.winners.map((c) => [c.name.en, c.won?.source])).toEqual([["Person 1", "3f65debe155a"]]);
    expect(figure(view, "Margin")).toBe("28,434 votes (19.27 percentage points)");
    expect(view.seatHref).toBeUndefined();
  });

  it("names no winner and no margin where no result is recorded, whoever is first (#74)", async () => {
    const view = await load({ margin_votes: null, margin_pct_points: null, candidates: [candidate(1, 1, null), candidate(2, 2, null)] });
    expect(view.winners).toEqual([]);
    expect(figure(view, "Margin")).toBeUndefined();
  });

  it("keeps the official order, with candidates whose votes are not recorded last and unranked", async () => {
    const view = await load({ candidates: [candidate(3, null, null), candidate(1, 1, null), candidate(2, 1, null)] });
    expect(view.candidates.map((c) => [c.name.en, c.position])).toEqual([["Person 1", 1], ["Person 2", 1], ["Person 3", null]]);
    expect(view.candidates[2].votes).toBeNull();
  });

  it("tells a zero from a figure not added, and names an added-up total as one", async () => {
    const view = await load();
    expect(figure(view, "NOTA")).toBe("0");
    expect(figure(view, "Rejected votes")).toBe("Not added yet");
    expect(figure(view, "Candidates’ votes added up")).toBe("1,46,684");
    expect(figure(await load({ valid_votes: fact(5) }), "Valid votes, without NOTA")).toBe("5");
  });

  it("is null for an unknown contest", async () => {
    vi.mocked(services.getContest).mockResolvedValue(null);
    expect(await loadContest("x")).toBeNull();
  });
});

describe("loadResultsPage", () => {
  beforeEach(() => {
    vi.mocked(services.listContests).mockResolvedValue([
      ...Array.from({ length: 21 }, (_, i) => contest({}, `ac:${i}`)),
      contest({ margin_votes: null, turnout_pct: null }, "ac:1", 2021),
    ]);
  });

  it("pages every contest and lists each election and seat once", async () => {
    const page = await loadResultsPage({ page: "2" });
    expect([page.total, page.pages, page.rows.length]).toEqual([22, 2, 2]);
    expect([page.elections.length, page.places.length]).toEqual([2, 21]);
    expect(page.rows.at(-1)?.caption.en).toBe("Assembly 2021");
  });

  it("narrows to a seat and an election; a seat with no results is an empty list, not all of them", async () => {
    expect((await loadResultsPage({ place: "ac:1" })).total).toBe(2);
    const [row] = (await loadResultsPage({ place: "ac:1", election: "e2026" })).rows;
    expect(row.href).toBe("/results/pap-contest%3Akl%2F2026%23ac%3A1");
    expect((await loadResultsPage({ place: "ac:140" })).total).toBe(0);
  });
});
