import { beforeEach, describe, expect, it, vi } from "vitest";
import * as services from "@/lib/api/services";
import type { ContestListItem, Fact, PersonDetail } from "@/lib/api/types";
import { loadPersonElections, toPersonElections } from "./elections";

vi.mock("@/lib/api/services");

type Election = PersonDetail["elections"][number];
const fact = <T,>(value: T, verified = true): Fact<T> => ({ value, verified, claim_id: "c1", source: "2caa67bcfed6", source_url: null });
const election = (year: number, more: Partial<Election> = {}): Election => ({
  contest_id: `contest:${year}`,
  declared_winner: true,
  election: { id: `e:${year}`, name: { en: `Kerala Assembly ${year}`, ml: `കേരള നിയമസഭ ${year}` }, year },
  party: fact({ id: "pap-party:in/inc", short_name: { en: "INC" } }),
  position: 1,
  seat: { id: "ac:78", name: { en: "Paravur", ml: "പറവൂർ" }, number: 78, type: "ac" },
  vote_share_pct: 49.3,
  votes: fact(78658),
  ...more,
});
const contest = (year: number, margin_votes: number | null, votes_polled: Fact<number> | null = fact(159900), count_on: string | null = null) =>
  ({ id: `contest:${year}`, election: { year, count_on }, margin_votes, votes_polled }) as ContestListItem;
const one = (e: Election, ...contests: ContestListItem[]) => toPersonElections([e], contests)[0];

describe("toPersonElections (#131)", () => {
  it("lists the newest first, each with the votes polled and margin of the same contest", () => {
    const rows = toPersonElections([election(2021), election(2026)], [contest(2021, 21301, fact(159217)), contest(2026, 20600)]);
    expect(rows.map((r) => [r.year, r.polled?.count, r.votes?.count, r.marginVotes])).toEqual([
      [2026, 159900, 78658, 20600],
      [2021, 159217, 78658, 21301],
    ]);
    expect(rows[0]).toMatchObject({ seat: { en: "Paravur", ml: "പറവൂർ" }, party: { en: "INC" }, won: true, href: "/results/contest%3A2026" });
  });

  it("puts two elections of one year in the order they were counted, the later first", () => {
    const general = election(2026, { contest_id: "contest:1" });
    const bye = election(2026, { contest_id: "contest:2" });
    const contests = [contest(1, 5, null, "2026-05-04"), contest(2, 5, null, "2026-11-20")];
    expect(toPersonElections([general, bye], contests).map((r) => r.id)).toEqual(["contest:2", "contest:1"]);
    expect(toPersonElections([bye, general], contests).map((r) => r.id)).toEqual(["contest:2", "contest:1"]);
    expect(toPersonElections([general, bye], [])).toHaveLength(2);
  });

  it("leaves the year out of a name only when the name ends with it", () => {
    const named = (en: string, ml: string) => one(election(2022, { election: { id: "e", name: { en, ml }, year: 2022 } })).name;
    expect(named("Kerala Assembly 2022", "കേരള നിയമസഭ 2022")).toEqual({ en: "Kerala Assembly", ml: "കേരള നിയമസഭ" });
    for (const name of ["Kerala Assembly by-election 2022 (AC 83)", "Lok Sabha 2021", "Kerala Assembly 2021-2022", "Ward 12022", "2022 election"]) {
      expect(named(name, name).en).toBe(name);
    }
  });

  it("keeps a win without a margin when it is null or the contest is not listed", () => {
    expect(one(election(2026), contest(2026, null))).toMatchObject({ won: true, marginVotes: null, polled: { count: 159900 } });
    expect(one(election(2026))).toMatchObject({ won: true, marginVotes: null, polled: null });
  });

  it("gives the seat's margin to its winner only, not to a loser or an unknown result", () => {
    for (const declared_winner of [false, null]) {
      expect(one(election(2026, { declared_winner }), contest(2026, 20600))).toMatchObject({ won: false, marginVotes: null, polled: { count: 159900 } });
    }
  });

  it("takes a missing number or a zero as not on record", () => {
    expect(one(election(2026, { votes: null }), contest(2026, 5, null))).toMatchObject({ votes: null, polled: null });
    expect(one(election(2026, { votes: fact(0) }), contest(2026, 0, fact(0)))).toMatchObject({ votes: null, polled: null, marginVotes: null });
    expect(one(election(2026), { ...contest(2026, 5), votes_polled: undefined, margin_votes: undefined } as unknown as ContestListItem)).toMatchObject({ polled: null, marginVotes: null });
  });

  it("marks votes, votes polled and a party that await a check", () => {
    const party = fact({ id: "pap-party:in/inc", short_name: { en: "INC" } }, false);
    expect(one(election(2026, { votes: fact(5, false), party }), contest(2026, 5, fact(9, false)))).toMatchObject({
      votes: { awaiting: true },
      polled: { awaiting: true },
      partyAwaiting: true,
    });
  });
});

describe("loadPersonElections (#131)", () => {
  const person = (...elections: Election[]) => vi.mocked(services.getPerson).mockResolvedValue({ elections } as PersonDetail);
  beforeEach(() => vi.resetAllMocks());

  it("reads every contest in one request, also for someone who never won", async () => {
    vi.mocked(services.listContests).mockResolvedValue([contest(2026, 20600), contest(2021, 21301)]);
    person(election(2026), election(2021));
    expect((await loadPersonElections("p")).map((e) => e.marginVotes)).toEqual([20600, 21301]);
    expect(services.listContests).toHaveBeenCalledTimes(1);
    person(election(2026, { declared_winner: false }));
    expect(await loadPersonElections("q")).toMatchObject([{ won: false, polled: { count: 159900 } }]);
    expect(services.listContests).toHaveBeenCalledTimes(2);
  });

  it("still lists the elections when the contests fail to load", async () => {
    person(election(2026));
    vi.mocked(services.listContests).mockRejectedValue(new Error("down"));
    expect(await loadPersonElections("p")).toMatchObject([{ year: 2026, won: true, marginVotes: null, polled: null, votes: { count: 78658 } }]);
  });

  it("asks for no contests without an election", async () => {
    person();
    expect(await loadPersonElections("p")).toEqual([]);
    expect(services.listContests).not.toHaveBeenCalled();
  });
});
