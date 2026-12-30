import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ getChangesPage: vi.fn(), getPerson: vi.fn(), getPlace: vi.fn(), getWork: vi.fn(), listParties: vi.fn() }));
vi.mock("@/lib/api/services", () => api);
const { changesHref, fieldLabel, kindLabel, loadChanges, readFilters, valueText } = await import(".");

const change = (type: string, id: string) => ({ type, id, claim_id: `${type}-${id}`, field: "name.en", old_value: null, new_value: "x" });
const answer = (data: unknown[], next?: string) => api.getChangesPage.mockResolvedValue({ data, meta: { total: 99 }, links: { self: "", next } });

beforeEach(() => vi.resetAllMocks());

describe("the change log (#114)", () => {
  it("follows links.next and keeps the filters", async () => {
    answer([], "/api/v1/changes?order=newest&type=person&corrections=true&limit=20&after=claim-20");
    const { filters, next, total } = await loadChanges({ type: "person", corrections: "true" });
    expect(api.getChangesPage).toHaveBeenCalledWith("person", true, "", "");
    expect(total).toBe(99);
    expect(changesHref({ ...filters, after: next! })).toBe("/changes?type=person&corrections=true&after=claim-20");
    answer([]);
    expect((await loadChanges({})).next).toBeNull();
  });

  it("treats a kind the API does not know as no filter", () => {
    expect(readFilters({ type: "constructor", corrections: "yes" })).toEqual({ type: "", corrections: false, id: "", after: "" });
  });

  it("reads each record once, and still shows a change whose record cannot be read", async () => {
    api.getPerson.mockResolvedValue({ name: { en: { value: "Hibi Eden" } } });
    api.getWork.mockRejectedValue(new Error("network"));
    api.getPlace.mockResolvedValue({ number: 3, local_body: { slug: "alangad-grama-panchayat", name: { en: "Alangad" } } });
    answer([change("person", "p"), change("person", "p"), change("work", "w"), change("ward", "gp:1/delimitation:2025/ward:3"), change("office_term", "o")]);
    const { rows } = await loadChanges({});
    expect(api.getPerson).toHaveBeenCalledTimes(1);
    expect(rows.map((row) => row.record && [row.record.name?.en, row.record.href])).toEqual([
      ["Hibi Eden", "/candidate/p"],
      ["Hibi Eden", "/candidate/p"],
      null,
      ["Ward 3, Alangad", "/ward/alangad-grama-panchayat-2025-ward-3"],
      null,
    ]);
  });

  it("names fields and kinds, and turns an unknown code into words", () => {
    expect(fieldLabel("category_code", "en")).toBe("Type of work");
    expect(fieldLabel("title.ml", "en")).toBe("Title (in Malayalam)");
    expect(fieldLabel("some_new_code", "ml")).toBe("Some new");
    expect(kindLabel("site_visit").en).toBe("Site visit");
  });

  it.each([
    ["is_multi_seat", false, "No"],
    ["declared_case_count", 0, "0"],
    ["electors", 1206698, "12,06,698"],
    ["amount_paise", 6200000000, "₹6.2 Cr"],
    ["sanction_financial_year_start", 2026, "2026-27"],
    ["recommended_on", "2026-07-15", "15 Jul 2026"],
    ["category_code", "normal_others", "Normal others"],
    ["other_spellings", ["SUCI(C)", "SUCI"], "SUCI(C), SUCI"],
    ["party_id", "pap-party:in/inc", "pap-party:in/inc"],
    ["name.en", null, null],
  ])("shows %s %j as %j", (field, value, text) => {
    expect(valueText(field, value, "en")).toBe(text);
  });
});
