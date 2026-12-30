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
const contest = (year: number, margin_votes: number | null) => ({ id: `contest:${year}`, margin_votes }) as ContestListItem;

describe("toPersonElections (#131)", () => {
  it("lists the newest first, each winner with the margin of the same contest", () => {
    const rows = toPersonElections([election(2021), election(2026)], [contest(2021, 21301), contest(2026, 20600)]);
    expect(rows.map((r) => [r.year, r.won, r.marginVotes])).toEqual([[2026, true, 20600], [2021, true, 21301]]);
    expect(rows[0]).toMatchObject({
      name: { en: "Kerala Assembly 2026", ml: "കേരള നിയമസഭ 2026" },
      seat: { en: "Paravur", ml: "പറവൂർ" },
      party: { en: "INC" },
      votes: { count: 78658, pct: 49.3, awaiting: false },
      href: "/results/contest%3A2026",
    });
  });

  it("keeps a win without a margin when it is null or the contest is not listed", () => {
    for (const contests of [[contest(2026, null)], []]) {
      expect(toPersonElections([election(2026)], contests)[0]).toMatchObject({ won: true, marginVotes: null });
    }
  });

  it("gives the seat's margin to its winner only, not to a loser or an unknown result", () => {
    for (const declared_winner of [false, null]) {
      expect(toPersonElections([election(2026, { declared_winner })], [contest(2026, 20600)])[0]).toMatchObject({ won: false, marginVotes: null });
    }
  });

  it("keeps missing votes missing, and marks votes and a party that await a check", () => {
    expect(toPersonElections([election(2026, { votes: null, vote_share_pct: null })], [])[0].votes).toBeNull();
    const party = fact({ id: "pap-party:in/inc", short_name: { en: "INC" } }, false);
    expect(toPersonElections([election(2026, { votes: fact(5, false), party })], [])[0]).toMatchObject({ votes: { awaiting: true }, partyAwaiting: true });
  });
});

describe("loadPersonElections (#131)", () => {
  const person = (...elections: Election[]) => vi.mocked(services.getPerson).mockResolvedValue({ elections } as PersonDetail);
  beforeEach(() => vi.resetAllMocks());

  it("reads every margin in one request", async () => {
    person(election(2026), election(2021));
    vi.mocked(services.listContests).mockResolvedValue([contest(2026, 20600), contest(2021, 21301)]);
    expect((await loadPersonElections("p")).map((e) => e.marginVotes)).toEqual([20600, 21301]);
    expect(services.listContests).toHaveBeenCalledTimes(1);
  });

  it("still lists the elections when the margins fail to load", async () => {
    person(election(2026));
    vi.mocked(services.listContests).mockRejectedValue(new Error("down"));
    expect(await loadPersonElections("p")).toMatchObject([{ year: 2026, won: true, marginVotes: null }]);
  });

  it("asks for no margins without a win", async () => {
    person();
    expect(await loadPersonElections("p")).toEqual([]);
    person(election(2026, { declared_winner: false }));
    expect(await loadPersonElections("p")).toHaveLength(1);
    expect(services.listContests).not.toHaveBeenCalled();
  });
});
