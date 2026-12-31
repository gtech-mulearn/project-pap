import { describe, expect, it } from "vitest";
import type { CoverageEntry, Fact, LangMap, Office, PersonListItem } from "@/lib/api/types";
import { countMlas, countSources, currentOffices, hasLocalBodies, sourceIds } from "./person";

describe("countSources", () => {
  it("counts each source record once, however deep its facts sit", () => {
    const person = {
      name: { en: { claim_id: "a", source: "s1", value: "Name" }, ml: { claim_id: "b", source: "s1", value: "പേര്" } },
      offices: [{ party: { claim_id: "c", source: "s2", value: {} }, start_on: { claim_id: "d", source: "s3" } }],
      slug: "x",
    };
    expect(countSources(person)).toBe(3);
  });

  it("ignores objects that are not facts", () => {
    expect(countSources({ source: "not-a-fact", list: [] })).toBe(0);
  });
});

describe("sourceIds", () => {
  it("lists each cited source once, in the order the facts cite them", () => {
    const fact = (source: string) => ({ claim_id: `c-${source}`, source, value: 1 });
    expect(sourceIds({ name: fact("b"), offices: [{ party: fact("a") }, { party: fact("b") }] })).toEqual(["b", "a"]);
  });
});

describe("countMlas (#48)", () => {
  const row = (seat: number, is_current = true) =>
    ({ place: { id: `ac:${seat}` }, is_current }) as Pick<PersonListItem, "place" | "is_current">;

  it("counts each seat with a sitting MLA once", () => {
    expect(countMlas([row(74), row(75), row(75), row(76, false)])).toBe(2);
    expect(countMlas([])).toBe(0);
  });
});

describe("hasLocalBodies (#48)", () => {
  const seat = (local_body_count: number, state?: CoverageEntry["state"], dataset = "local_bodies") => ({
    summary: { local_body_count },
    coverage: state ? [{ dataset, state, last_checked_at: null, recorded_for: null }] : [],
  });

  it("is true when some are on record", () => {
    expect(hasLocalBodies(seat(6))).toBe(true);
  });

  it("takes 0 as real only when the register says the local bodies are complete", () => {
    expect(hasLocalBodies(seat(0, "available"))).toBe(true);
    expect(hasLocalBodies(seat(0))).toBe(false);
    expect(hasLocalBodies(seat(0, "partial"))).toBe(false);
    expect(hasLocalBodies(seat(0, "not_added_yet"))).toBe(false);
    expect(hasLocalBodies(seat(0, "available", "wards"))).toBe(false);
  });
});

describe("currentOffices (#49)", () => {
  const fact = <T,>(value: T, source: string): Fact<T> => ({ value, verified: true, claim_id: `c-${source}`, source, source_url: null });
  const office = (level: string, name: string, start: string, more: Partial<Office> = {}): Office => ({
    level,
    role: level,
    place: { id: `place:${name}`, name: { en: name }, number: null, type: "assembly_constituency" },
    party: null,
    portfolio: null,
    start_on: fact(start, `s-${start}`),
    end_on: null,
    is_current: true,
    term: "2026",
    ...more,
  });
  const mla = office("mla", "Paravur", "2026-05-05", { portfolio: fact({ en: "Chief Minister (Finance)" }, "stray") });
  const chief = office("chief_minister", "Keralam", "2026-05-18", { portfolio: fact({ en: "Finance, Law" }, "s-2026-05-18") });
  const past = office("mla", "Paravur", "2021-05-03", { is_current: false, end_on: "2026-05-06", term: "2021" });
  const card = { type: "web_page", issued_by: null, official_reference: null, document_on: null, source_url: null };
  const sources = [{ ...card, id: "s-2026-05-18", title: { en: "Council of Ministers" } }];

  it("lists each current office from its own row, the page's own first", () => {
    const [first, second, ...rest] = currentOffices({ offices: [chief, past, mla], sources }, mla);
    expect(rest).toEqual([]);
    expect(first).toMatchObject({ level: "mla", place: { en: "Paravur" }, start: "2026-05-05", portfolio: null });
    expect(first.sources).toEqual([{ id: "s-2026-05-05", title: null }]);
    expect(first.startSourceId).toBe("s-2026-05-05");
    expect(second).toMatchObject({ role: { en: "Chief Minister" }, start: "2026-05-18", portfolio: { en: "Finance, Law" } });
    expect(second.sources).toEqual([{ id: "s-2026-05-18", title: { en: "Council of Ministers" } }]);
  });

  it("gives a portfolio its Malayalam, unless the API sends it or a department is not known", () => {
    const ml = (portfolio: LangMap) =>
      currentOffices({ offices: [mla, office("minister", "Keralam", "2026-05-18", { portfolio: fact(portfolio, "s") })] }, mla)[1].portfolio?.ml;
    expect(ml({ en: "Minister for Fisheries, Harbour Engineering and Social Justice" })).toBe(
      "മത്സ്യബന്ധനം, ഹാർബർ എൻജിനീയറിങ്, സാമൂഹിക നീതി വകുപ്പ് മന്ത്രി",
    );
    // A department with "and" in its own name is one department.
    expect(ml({ en: "Finance, Law, General Administration, Planning and Economic Affairs and other departments" })).toBe(
      "ധനകാര്യം, നിയമം, പൊതുഭരണം, ആസൂത്രണ സാമ്പത്തിക കാര്യം, മറ്റ് വകുപ്പുകൾ",
    );
    expect(ml({ en: "Minister for Law", ml: "നിയമ മന്ത്രി" })).toBe("നിയമ മന്ത്രി");
    expect(ml({ en: "Minister for Law and Unknown Affairs" })).toBeUndefined();
  });

  it("gives an end year only when the API sends one (#59)", () => {
    const ward = office("ward_member", "Ward 12", "2025-12-21", { term: "2025-2030" });
    expect(currentOffices({ offices: [mla, ward] }, mla).map((o) => o.term)).toEqual([
      { start: "2026", end: null },
      { start: "2025", end: "2030" },
    ]);
  });

  it("never lists a past office as current", () => {
    const pastMinister = office("minister", "Keralam", "2021-05-20", { is_current: false });
    expect(currentOffices({ offices: [mla, past, pastMinister] }, mla).map((o) => o.start)).toEqual(["2026-05-05"]);
  });
});
