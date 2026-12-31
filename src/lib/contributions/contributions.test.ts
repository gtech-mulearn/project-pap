import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";

const api = vi.hoisted(() =>
  Object.fromEntries(["getChangesPage", "getContest", "getContributionsPage", "getPerson", "getPlace", "getPromise", "getSourceRecord", "getWork", "listParties"].map((name) => [name, vi.fn()])),
);
vi.mock("@/lib/api/services", () => api);
const { contributionsHref, loadContributions, readFilters } = await import(".");

const row = (action: string, type: string, id: string, field = "name.en") => ({ id: `c-${id}`, action, field, on: "2026-12-28", record: { id, type } });
const answer = (data: unknown[], next?: string) => api.getContributionsPage.mockResolvedValue({ data, meta: { total: 39276 }, links: { self: "", next } });

beforeEach(() => vi.resetAllMocks());

describe("the contributions list (#139)", () => {
  it.each([
    ["collected", "Collected", "ശേഖരിച്ചത്", 39276],
    ["corrected", "Corrected", "തിരുത്തിയത്", 39276],
    ["checked", "Checked", "പരിശോധിച്ചത്", null], // test marks: their number is never shown
  ] as const)("asks for %s, names it in both languages and gives its total", async (action, en, ml, total) => {
    answer([row(action, "office_term", "t")]);
    const page = await loadContributions({ action });
    expect(api.getContributionsPage).toHaveBeenCalledWith(action, "");
    expect(page.rows[0].action).toEqual({ en, ml });
    expect(page.total).toBe(total);
  });

  it("gives no total for everything, as it holds the checks, and treats an unknown action as everything", async () => {
    answer([]);
    expect(await loadContributions({})).toEqual({ filters: { action: "", after: "" }, rows: [], total: null, next: null, lost: false });
    expect(["nonsense", ["corrected", "x"], undefined].map((action) => readFilters({ action }).action)).toEqual(["", "corrected", ""]);
  });

  it("links a record only to a page that exists", async () => {
    api.getPerson.mockResolvedValue({ name: { en: { value: "Hibi Eden" }, ml: { value: "ഹൈബി ഈഡൻ" } } });
    api.getPromise.mockResolvedValue(null);
    api.getWork.mockRejectedValue(new Error("network"));
    api.getSourceRecord.mockResolvedValue({});
    api.getContest.mockResolvedValue({ seat: { name: { en: "Paravur" }, number: 78 } });
    answer([
      row("collected", "person", "p"),
      row("collected", "promise", "gone"),
      row("collected", "work", "w"),
      row("collected", "office_term", "t"),
      row("collected", "contest", "s"),
      row("collected", "source_record", "pap-src:link:afc322dfed265f5bf5877451"),
    ]);
    const { rows } = await loadContributions({});
    expect(rows.map((r) => r.record?.href ?? null)).toEqual(["/candidate/p", null, null, null, "/results/s", "/source/afc322dfed26"]);
    expect(rows[0].record?.name?.ml).toBe("ഹൈബി ഈഡൻ");
  });

  // Real IDs of the live API, one of each kind (31 Dec 2026).
  const KL = "ocd-division/country:in/state:kl";
  const PERSON = "pap-person:01a2a130-f79a-772f-bbe4-b27fbcda90f5";
  const AFFIDAVIT = `pap-affidavit:eci/in/2024-04/pc-general#${KL}/delimitation:2008/pc:13#${PERSON}@undated`;
  it.each([
    ["affidavit", AFFIDAVIT],
    ["affidavit_case", `${AFFIDAVIT}#case:st-245-2019`],
    ["affidavit_asset", `${AFFIDAVIT}#asset:movable-assets-total:self`],
    ["affidavit_liability", `${AFFIDAVIT}#liability:loans-from-banks-financial-institutions-and-others-total:self`],
    ["affidavit_education", `${AFFIDAVIT}#education:49a2fa21e25c`],
    ["candidacy", `pap-candidacy:eci/kl/2021-04/ac-general#${KL}/delimitation:2008/ac:85#${PERSON}`],
  ])("links %s to its person, and still says what the record is", async (type, id) => {
    api.getPerson.mockResolvedValue({ name: { en: { value: "Hibi Eden" }, ml: { value: "ഹൈബി ഈഡൻ" } } });
    answer([row("checked", type, id)]);
    const [first] = (await loadContributions({})).rows;
    expect(api.getPerson).toHaveBeenCalledWith(PERSON);
    expect(first.record).toEqual({ name: { en: "Hibi Eden", ml: "ഹൈബി ഈഡൻ" }, href: `/candidate/${PERSON}` });
    expect(first.kind.en).toMatch(/affidavit|Candidate/i);

    api.getPerson.mockResolvedValue(null);
    expect((await loadContributions({})).rows[0].record).toBeNull();
  });

  const name = { value: { en: "Ernakulam", ml: "എറണാകുളം" } };
  const body = { slug: "kochi-corporation", name: { en: "Kochi", ml: "കൊച്ചി" } };
  it.each([
    ["a ward", `${KL}/mcorp:252220/delimitation:2025/ward:49`, { type: "ward", slug: "ward-49", number: 49, local_body: body }, "/ward/kochi-corporation-2025-ward-49"],
    ["a local body", `${KL}/mcorp:252220`, { type: "local_body", slug: "kochi-corporation", name }, "/place/kochi-corporation"],
    ["an assembly seat", `${KL}/delimitation:2008/ac:82`, { type: "assembly_constituency", slug: "ernakulam", name }, "/place/ernakulam"],
    ["a Lok Sabha seat", `${KL}/delimitation:2008/pc:12`, { type: "lok_sabha_constituency", slug: "ernakulam", name }, "/place/ernakulam-lok-sabha"],
    ["a district: no page, though a seat has its slug", `${KL}/district:555`, { type: "district", slug: "ernakulam", name }, null],
    ["a place the API does not have", `${KL}/gp:1`, null, null],
  ])("links a boundary to its place: %s", async (_, id, place, href) => {
    api.getPlace.mockResolvedValue(place && { id, ...place });
    answer([row("checked", "boundary", `pap-boundary:${id}@ksmart-2025`, "geometry_sha256")]);
    const [first] = (await loadContributions({})).rows;
    expect(api.getPlace).toHaveBeenCalledWith(id);
    expect(first.record?.href ?? null).toBe(href);
    expect([first.kind, first.field]).toEqual([
      { en: "Boundary on the map", ml: "മാപ്പിലെ അതിർത്തി" },
      { en: "Shape", ml: "ആകൃതി" },
    ]);
  });

  it("puts kinds and fields in plain words", async () => {
    answer([row("collected", "affidavit_education", "e", "qualification.en"), row("collected", "office_term", "t", "start_on"), row("collected", "new_kind", "n", "new_field")]);
    const { rows } = await loadContributions({});
    expect(rows.map((r) => [r.kind.en, r.field.en])).toEqual([
      ["Education in an affidavit", "Qualification (in English)"],
      ["Term in office", "Start date"],
      ["New kind", "New field"],
    ]);
    expect(rows[0].field.ml).toBe("യോഗ്യത (ഇംഗ്ലീഷിൽ)");
  });

  it("passes on nothing about who did it, even if the API sends it", async () => {
    answer([{ ...row("checked", "office_term", "t"), by: "A Person", email: "a@example.org", staff_id: "staff-7" }]);
    expect(JSON.stringify(await loadContributions({ action: "checked" }))).not.toMatch(/A Person|example|staff/);
  });

  it("keeps the place in the list in the address, from links.next", async () => {
    answer([], "/api/v1/contributions?limit=20&order=newest&after=c-20");
    expect((await loadContributions({})).next).toBe("c-20");
    await loadContributions({ action: "corrected", after: "c-20" });
    expect(api.getContributionsPage).toHaveBeenLastCalledWith("corrected", "c-20");
    expect(contributionsHref({ action: "corrected", after: "c-20" })).toBe("/contributors?action=corrected&after=c-20");
  });

  it("says when `after` is no place in the list, but not when the API is down or busy", async () => {
    const fail = (status: number) => api.getContributionsPage.mockRejectedValue(new ApiError(status, "x", "x", "/contributions"));
    fail(400);
    expect(await loadContributions({ after: "nonsense" })).toMatchObject({ lost: true, rows: [], next: null });
    await expect(loadContributions({})).rejects.toMatchObject({ status: 400 });
    for (const status of [0, 429, 503]) {
      fail(status);
      await expect(loadContributions({ after: "c-20" })).rejects.toMatchObject({ status });
    }
  });

  it("lets an API error through, for the page to say so", async () => {
    api.getContributionsPage.mockRejectedValue(new ApiError(503, "unavailable", "down", "/contributions"));
    await expect(loadContributions({})).rejects.toMatchObject({ status: 503 });
  });
});
