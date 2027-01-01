// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ getAffidavit: vi.fn(), getChangesPage: vi.fn(), getPerson: vi.fn(), listParties: vi.fn() }));
vi.mock("@/lib/api/services", () => api);
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/components/sections/places", () => ({ PlaceFootnote: () => null })); // it reads the reader's session
const { loadChanges } = await import("@/lib/changes");
const { ChangesView } = await import("./ChangesView");

const PERSON = "pap-person:01a2a130-f79a-772f-bbe4-b27fbcda90f5";
const AFFIDAVIT = `pap-affidavit:eci/xx/1#ocd-division/country:in/state:kl/delimitation:2008/pc:1#${PERSON}@undated`;
const LISTED = `${AFFIDAVIT}#case:st-1-2019`;
const GONE = `${AFFIDAVIT}#case:gone`;
const change = (type: string, id: string, field: string, new_value: unknown, reason: unknown = null) => ({
  type, id, claim_id: `${id}-${field}`, field, old_value: null, new_value, reason, changed_at: "2026-12-31 04:25:17+00:00", source: "0def1e1eb229",
});
const CAUTION = { en: /A pending case is not a conviction/, ml: /തീർപ്പാകാത്ത കേസ് ശിക്ഷയല്ല/ };

async function show(lang: "en" | "ml", data: unknown[], query = {}, next?: string) {
  api.getChangesPage.mockResolvedValue({ data, meta: { total: 1020 }, links: { self: "", next } });
  render(<ChangesView lang={lang} page={await loadChanges(query)} />);
  return document.body.textContent!;
}

beforeEach(() => {
  vi.resetAllMocks();
  api.getAffidavit.mockResolvedValue({
    person: { id: PERSON, name: { en: "Hibi Eden", ml: "ഹൈബി ഈഡൻ" } },
    election: { name: { en: "Lok Sabha 2024", ml: "ലോകസഭ 2024" } },
    cases: [{ id: LISTED, case_number: { value: "ST 1/2019" } }],
  });
  api.listParties.mockResolvedValue([]);
});
afterEach(cleanup);

describe("ChangesView (#230)", () => {
  it.each([
    ["en", {}, ""],
    ["ml", {}, "/ml"],
    ["en", { id: LISTED }, ""],
    ["ml", { id: LISTED }, "/ml"],
  ] as const)("names the person, links the declaration and gives the caution with every case entry: %s %j", async (lang, query, base) => {
    const text = await show(lang, [change("affidavit_case", LISTED, "sentence.en", "Fined"), change("affidavit_case", LISTED, "convicted", true)], query);
    const entries = screen.getAllByRole("listitem").filter((li) => li.querySelector("h3"));
    expect(entries).toHaveLength(2);
    for (const entry of entries) {
      const link = entry.querySelector("h3 a")!;
      expect(link.textContent).toContain("ST 1/2019");
      expect(link.textContent).toContain(lang === "en" ? "Hibi Eden" : "ഹൈബി ഈഡൻ");
      expect(link.getAttribute("href")).toBe(`${base}/candidate/${PERSON}/declaration`);
      expect(entry.textContent).toMatch(CAUTION[lang]);
    }
    expect(text).not.toMatch(/pap-|ocd-/);
  });

  it.each(["en", "ml"] as const)("shows a record without a page, unknown values and a reason with no ID: %s", async (lang) => {
    const text = await show(lang, [
      change("election", "pap-election:eci/in/2024-04/pc-general", "poll_on", "2024-04-26"),
      change("office_term", "pap-term:odd", "party_id", "pap-party:in/none", { en: "Merged into pap-party:in/other." }),
    ]);
    expect(text).toContain(lang === "en" ? "Polling date" : "വോട്ടെടുപ്പ് തീയതി");
    expect(text).not.toMatch(/pap-|ocd-/);
    expect(text).not.toMatch(CAUTION[lang]);
  });

  it("shows no name and no value of a case that is left out, also at its own address", async () => {
    const text = await show("en", [change("affidavit_case", GONE, "sentence.en", "Fined")], { id: GONE });
    expect(text).not.toMatch(/Hibi|Fined|pap-|ocd-/);
    expect(document.body.innerHTML).not.toContain("/declaration");
    expect(text).toContain("Some entries on this page are not shown");
  });

  it("says so when every row is left out, and still leads on", async () => {
    api.getAffidavit.mockRejectedValue(new Error("network"));
    const text = await show("en", [change("affidavit_case", LISTED, "sentence.en", "Fined")], { type: "affidavit_case", after: "c-20" }, "/api/v1/changes?after=c-40");
    expect(text).toContain("Some entries on this page are not shown");
    expect(text).not.toContain("No changes match");
    expect(text).toContain("1,020");
    expect(screen.getByRole("link", { name: /Next/ }).getAttribute("href")).toBe("/changes?type=affidavit_case&after=c-40");
    expect(screen.getByRole("link", { name: /Back to the newest/ })).toBeTruthy();
  });

  it("says that nothing matches only when nothing does", async () => {
    const text = await show("en", []);
    expect(text).toContain("No changes match these filters.");
    expect(text).not.toContain("Some entries");
  });
});
