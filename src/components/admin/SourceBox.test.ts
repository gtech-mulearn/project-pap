import { describe, expect, it } from "vitest";
import type { KindSpec } from "@/lib/staff/client";
import { collectorAllowed, emptySource, readSource, sourceOption } from "./SourceBox";

const kind = (code: string, types: string[] = []): KindSpec => ({ kind: code, label: code, can_create: true, fields: types.map((type, i) => ({ key: `f${i}`, type, label: "", required: false })) });

describe("Source box", () => {
  it("shows a source choice with its details (a real row of GET /sources)", () => {
    const o = sourceOption({
      id: "pap-src:link:f36f51d8",
      label: "https://gpura.org/items/2021-kerala-udf-manifesto/",
      values: { document_on: { value: "2021-03-20" }, "title.en": { value: null }, "issuer_name.en": { value: null }, record_type_code: { value: "manifesto", label: "Manifesto" } },
      hash12: "f36f51d8fe6a",
      file: null,
      link_only: true,
      cited: { claims: 1601, records: 799 },
    });
    expect(o.label).toBe("https://gpura.org/items/2021-kerala-udf-manifesto/");
    expect(o.hint).toBe("dated 20-03-2021 · Manifesto · web link · ID f36f51d8fe6a · link only (not republished) · cited by 799 records");
  });

  it("offers 'Collected by our team' only where an official document is not needed (D34)", () => {
    expect(collectorAllowed(kind("person", ["text"]))).toBe(true);
    expect(collectorAllowed(kind("affidavit_case"))).toBe(false);
    expect(collectorAllowed(kind("candidacy"))).toBe(false);
    expect(collectorAllowed(kind("money_event", ["date", "paise"]))).toBe(false);
    expect(collectorAllowed(undefined)).toBe(true);
  });

  it("takes the document's date day first and sends it as YYYY-MM-DD", () => {
    const link = { ...emptySource("link"), url: "https://example.org/a", title: "A", publisher: "B" };
    expect(readSource({ ...link, document_on: "20-03-2021" }).source).toMatchObject({ document_on: "2021-03-20" });
    expect(readSource({ ...link, document_on: "31-02-2021" }).error).toBeTruthy();
    expect(readSource({ ...emptySource("collector"), team: "T", method: "m", collected_on: "01-01-2999" }).error).toBeTruthy();
    expect(readSource({ ...emptySource("collector"), team: "T", method: "m", collected_on: "01-01-2026" }).source).toEqual({ collector: { team: "T", collected_on: "2026-01-01", method: "m" } });
  });
});
