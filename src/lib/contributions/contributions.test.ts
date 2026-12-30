import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";

const envelope = vi.hoisted(() => vi.fn());
const api = vi.hoisted(() =>
  Object.fromEntries(["getChangesPage", "getContest", "getPerson", "getPlace", "getPromise", "getSourceRecord", "getWork", "listParties"].map((name) => [name, vi.fn()])),
);
vi.mock("@/lib/api/client", async (original) => ({ ...(await original<object>()), apiGetEnvelope: envelope }));
vi.mock("@/lib/api/services", () => api);
const { loadContributions, readAction } = await import(".");
const { fetchMoreContributions } = await import("./actions");

const row = (action: string, type: string, id: string, field = "name.en") => ({ id: `c-${id}`, action, field, on: "2026-12-28", record: { id, type } });
const answer = (data: unknown[], next?: string) => envelope.mockResolvedValue({ data, meta: { total: 39276 }, links: { self: "", next } });

beforeEach(() => vi.resetAllMocks());

describe("the contributions list (#139)", () => {
  it.each([
    ["collected", "Collected", "ശേഖരിച്ചത്", 39276],
    ["corrected", "Corrected", "തിരുത്തിയത്", 39276],
    ["checked", "Checked", "പരിശോധിച്ചത്", null], // test marks: their number is never shown
  ] as const)("asks for %s, names it in both languages and gives its total", async (action, en, ml, total) => {
    answer([row(action, "office_term", "t")]);
    const page = await loadContributions(action);
    expect(envelope).toHaveBeenCalledWith("/contributions", { order: "newest", action, after: undefined, limit: 20 });
    expect(page.rows[0].action).toEqual({ en, ml });
    expect(page.total).toBe(total);
  });

  it("gives no total for everything, as it holds the checks, and treats an unknown action as everything", async () => {
    answer([]);
    expect(await loadContributions("")).toEqual({ action: "", rows: [], total: null, next: null });
    expect([readAction("nonsense"), readAction(["corrected", "x"]), readAction(undefined)]).toEqual(["", "corrected", ""]);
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
    const { rows } = await loadContributions("");
    expect(rows.map((r) => r.record?.href ?? null)).toEqual(["/candidate/p", null, null, null, "/results/s", "/source/afc322dfed26"]);
    expect(rows[0].record?.name?.ml).toBe("ഹൈബി ഈഡൻ");
  });

  it("puts kinds and fields in plain words", async () => {
    answer([row("collected", "affidavit_education", "e", "qualification.en"), row("collected", "office_term", "t", "start_on"), row("collected", "new_kind", "n", "new_field")]);
    const { rows } = await loadContributions("");
    expect(rows.map((r) => [r.kind.en, r.field.en])).toEqual([
      ["Education in an affidavit", "Qualification (in English)"],
      ["Term in office", "Start date"],
      ["New kind", "New field"],
    ]);
    expect(rows[0].field.ml).toBe("യോഗ്യത (ഇംഗ്ലീഷിൽ)");
  });

  it("passes on nothing about who did it, even if the API sends it", async () => {
    answer([{ ...row("checked", "office_term", "t"), by: "A Person", email: "a@example.org", staff_id: "staff-7" }]);
    expect(JSON.stringify(await loadContributions("checked"))).not.toMatch(/A Person|example|staff/);
  });

  it("loads more from links.next, and refuses a place that is not one", async () => {
    answer([], "/api/v1/contributions?limit=20&order=newest&after=c-20");
    expect((await loadContributions("")).next).toBe("c-20");
    await fetchMoreContributions("corrected", "c-20");
    expect(envelope).toHaveBeenLastCalledWith("/contributions", { order: "newest", action: "corrected", after: "c-20", limit: 20 });
    await expect(fetchMoreContributions("", "../people?x=1")).rejects.toThrow();
  });

  it("lets an API error through, for the page to say so", async () => {
    envelope.mockRejectedValue(new ApiError(503, "unavailable", "down", "/contributions"));
    await expect(loadContributions("")).rejects.toMatchObject({ status: 503 });
  });
});
