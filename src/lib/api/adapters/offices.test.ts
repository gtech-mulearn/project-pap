import { afterEach, describe, expect, it, vi } from "vitest";
import { roleLabel } from "@/data/live-copy";
import type { Office } from "../types";
import { knownOffices, officesInOrder, primaryOffice } from "./offices";

/** An office as GET /people/{id} returns it (only the fields these functions read matter). */
function office(level: string, opts: { current?: boolean; place?: string; type?: Office["place"]["type"] } = {}): Office {
  return {
    level,
    role: level,
    place: { id: opts.place ?? `place:${level}`, name: { en: level }, number: null, type: opts.type ?? "assembly_constituency" },
    party: null,
    portfolio: null,
    start_on: null,
    end_on: null,
    is_current: opts.current ?? true,
    term: "2026",
  } as Office;
}

const kerala = { place: "ocd-division/country:in/state:kl", type: "state" as const };

afterEach(() => vi.restoreAllMocks());

describe("primaryOffice", () => {
  it("keeps the MLA seat primary for a Minister, whatever the API order", () => {
    const mla = office("mla");
    expect(primaryOffice([office("minister", kerala), mla])).toBe(mla);
    expect(primaryOffice([mla, office("minister", kerala)])).toBe(mla);
  });

  it("keeps the MLA seat primary for the Chief Minister", () => {
    const mla = office("mla");
    expect(primaryOffice([office("chief_minister", kerala), mla, office("mla", { current: false })])).toBe(mla);
  });

  it("skips an unknown level without throwing", () => {
    const mla = office("mla");
    expect(primaryOffice([office("governor", kerala), mla])).toBe(mla);
  });

  it("picks the highest current seat, else the latest seat office", () => {
    const mp = office("mp", { type: "lok_sabha_constituency" });
    expect(primaryOffice([office("mla"), mp])).toBe(mp);
    const past = office("mla", { current: false });
    expect(primaryOffice([past, office("mla", { current: false })])).toBe(past);
  });

  it("has no primary office without a seat office", () => {
    expect(primaryOffice([office("minister", kerala)])).toBeUndefined();
    expect(primaryOffice([])).toBeUndefined();
  });
});

describe("level handling", () => {
  it("lists the Chief Minister / Minister office before the seat, current before past", () => {
    const list = officesInOrder([office("mla", { current: false }), office("mla"), office("chief_minister", kerala)]);
    expect(list.map((o) => [o.level, o.is_current])).toEqual([
      ["chief_minister", true],
      ["mla", true],
      ["mla", false],
    ]);
  });

  it("skips an unknown level and logs it once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const offices = [office("deputy_speaker", kerala), office("mla")];
    expect(knownOffices(offices).map((o) => o.level)).toEqual(["mla"]);
    expect(officesInOrder(offices).map((o) => o.level)).toEqual(["mla"]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('"deputy_speaker"');
  });

  it("names the state offices in English and Malayalam", () => {
    expect(roleLabel("chief_minister")).toEqual({ en: "Chief Minister", ml: "മുഖ്യമന്ത്രി" });
    expect(roleLabel("minister")).toEqual({ en: "Minister", ml: "മന്ത്രി" });
  });
});
