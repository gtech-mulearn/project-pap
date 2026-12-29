import { describe, expect, it } from "vitest";
import type { Fact, Funds, Observation, PromiseApi, Representative, Work } from "@/lib/api/types";
import { personRow } from "@/lib/api/adapters/common";
import { siteCheck } from "@/lib/api/adapters/records";
import { toPersonFund } from "./funds";
import { toPersonProject } from "./projects";
import { toPersonPromise } from "./promises";

/** A fact as the API sends it; `verified: false` is one person's extraction, not yet checked (the "?"). */
const fact = <T,>(value: T, verified: boolean): Fact<T> => ({ value, verified, claim_id: "c1", source: "abc123def456", source_url: null });

const work = (verified: boolean): Work => ({
  id: "w1",
  title: fact({ en: "Road" }, verified),
  status: "no_record",
  category: null,
  fund: null,
  sanctioned_paise: null,
  released_paise: null,
  spent_paise: null,
  is_multi_seat: false,
});

const promise = (verified: boolean): PromiseApi => ({
  id: "p1",
  number: 1,
  text: fact({ en: "Water for all" }, verified),
  status: "no_record",
  topic: null,
  issuer: null,
  manifesto_id: "m1",
  evidence_count: 0,
});

const rep = (verified: boolean): Representative => ({
  for_place: { id: "ocd-division/country:in/state:kl/ac:77", name: { en: "Kalamassery" }, number: 77, type: "assembly_constituency" },
  level: "mla",
  role: "mla",
  person: { id: "pap-person:1", name: { en: "A" }, slug: "a" },
  party: fact({ id: "iuml", short_name: { en: "IUML" } }, verified),
  portfolio: null,
  start_on: null,
  term: "2021",
});

describe("the ? mark follows each fact's verified flag", () => {
  it("on a work's title", () => {
    expect(toPersonProject(work(false)).titleAwaiting).toBe(true);
    expect(toPersonProject(work(true)).titleAwaiting).toBe(false);
  });

  it("on a promise's text", () => {
    expect(toPersonPromise(promise(false), 2021).titleAwaiting).toBe(true);
    expect(toPersonPromise(promise(true), 2021).titleAwaiting).toBe(false);
  });

  it("on a representative's party", () => {
    expect(personRow(rep(false)).partyAwaiting).toBe(true);
    expect(personRow(rep(true)).partyAwaiting).toBe(false);
  });

  it("but not on a party that is not on record: there is no claim to check", () => {
    const party = { value: { id: null, independent: false }, verified: false, claim_id: null, source: null } as unknown as Representative["party"];
    expect(personRow({ ...rep(false), party })).toMatchObject({ party: { status: "not_on_record" }, partyAwaiting: false });
  });

  it("on a fund's amounts", () => {
    const position = (verified: boolean): Funds["positions"][number] => ({
      id: "f1",
      financial_year_start: 2026,
      as_of: null,
      is_latest: true,
      fund: { id: "mplads", group: "mp_fund", name: { en: "MPLADS" } },
      allocated_paise: fact(100, true),
      sanctioned_paise: fact(50, verified),
      released_paise: null,
      spent_paise: null,
    });
    const awaiting = (verified: boolean) => toPersonFund(position(verified)).amounts.filter((a) => a.awaiting).map((a) => a.kind);
    expect(awaiting(false)).toEqual(["sanctioned"]);
    expect(awaiting(true)).toEqual([]);
  });

  it("on a site check", () => {
    const check = (verified: boolean): Observation => ({
      id: "o1",
      kind: "work_site_check",
      source_kind: "our_observation",
      observed_on: fact("2026-12-01", true),
      how_known: null,
      observation: fact({ en: "Road laid" }, verified),
      stage_seen: null,
      work_done_pct: null,
      work: null,
      ward: null,
      sources: [],
    });
    expect(siteCheck(check(false)).awaiting).toBe(true);
    expect(siteCheck(check(true)).awaiting).toBe(false);
  });
});
