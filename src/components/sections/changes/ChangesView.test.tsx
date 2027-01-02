// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ getAffidavit: vi.fn(), getChangesPage: vi.fn(), getPerson: vi.fn(), getPlace: vi.fn(), listParties: vi.fn() }));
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
const KL = "ocd-division/country:in/state:kl";
const term = (office: string) => `pap-term:${office}`;
const headings = () => screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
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

  describe("which office a term is (#230)", () => {
    beforeEach(() => {
      api.getPlace.mockImplementation(async (id: string) =>
        id === KL
          ? { type: "state", slug: "keralam", name: { value: { en: "Keralam", ml: "കേരളം" } } }
          : { type: "local_body", slug: "alangad-grama-panchayat", name: { value: { en: "Alangad", ml: "ആലങ്ങാട്" } } },
      );
    });
    const rows = [
      change("office_term", term(`${KL}/gp:221041#president@2025-2030`), "start_on", "2025-12-27"),
      change("office_term", term(`${KL}/gp:221041#vice_president@2025-2030`), "start_on", "2025-12-27"),
      change("office_term", term(`${KL}#chief_minister@2026`), "start_on", "2026-05-18"),
      change("office_term", term(`${KL}/gp:221041#unknown@2025-2030`), "start_on", "2025-12-27"),
    ];

    it.each([
      ["en", ["President, Alangad · Start date", "Vice president, Alangad · Start date", "Chief Minister · Start date", "Alangad · Start date"]],
      ["ml", ["പ്രസിഡന്റ്, ആലങ്ങാട് · ആരംഭ തീയതി", "Vice president, ആലങ്ങാട് · ആരംഭ തീയതി", "മുഖ്യമന്ത്രി · ആരംഭ തീയതി", "ആലങ്ങാട് · ആരംഭ തീയതി"]],
    ] as const)("names the office and the place, and no office it does not know: %s", async (lang, expected) => {
      const text = await show(lang, rows);
      expect(headings()).toEqual(expected);
      expect(text).not.toMatch(/pap-|ocd-|_/);
      // An office without a Malayalam name is English text on the Malayalam page.
      expect(document.querySelector('h3 [lang="en"]')?.textContent).toBe(lang === "ml" ? "Vice president" : undefined);
      expect(api.getPlace).toHaveBeenCalledTimes(4); // one a record, as without the office
    });

    it.each([[0, "President, Alangad"], [2, "Chief Minister"]])("says it above the changes of one term too (%i)", async (i, title) => {
      await show("en", [rows[i]], { id: rows[i].id });
      expect(screen.getByText("Changes in every record").parentElement!.textContent).toContain(title);
      expect(headings()).toEqual(["Start date"]);
    });

    it("still names the office when the place cannot be read", async () => {
      api.getPlace.mockRejectedValue(new Error("network"));
      await show("en", [rows[1]]);
      expect(headings()).toEqual(["Vice president · Start date"]);
    });
  });

  it.each([
    ["en", ["Election · Polling date", "Fund · Year", "Term in office · Start date"]],
    ["ml", ["തിരഞ്ഞെടുപ്പ് · വോട്ടെടുപ്പ് തീയതി", "ഫണ്ട് · വർഷം", "പദവിക്കാലം · ആരംഭ തീയതി"]],
  ] as const)("says what kind of record it is when it has no name here: %s", async (lang, expected) => {
    const text = await show(lang, [
      change("election", "pap-election:eci/in/2024-04/pc-general", "poll_on", "2024-04-26"),
      change("fund_scheme", "pap-scheme:in/mplads", "year", 2025),
      change("office_term", "pap-term:odd", "start_on", "2025-12-27"),
    ]);
    expect(headings()).toEqual(expected);
    expect(text).not.toMatch(/pap-|ocd-/);
    // Also on the page of that record alone, where the heading is only the field.
    cleanup();
    expect(await show(lang, [change("election", "pap-election:x", "poll_on", "2024-04-26")], { id: "pap-election:x" })).toContain(`${expected[0].split(" · ")[0]} · 31`);
  });

  it("gives a name in a reason its own language when it is not the reason's (#230)", async () => {
    api.listParties.mockResolvedValue([
      { id: "pap-party:in/inc", slug: "inc", name: { en: "Congress", ml: "കോൺഗ്രസ്" } },
      { id: "pap-party:in/x", slug: "x", name: { en: "Party X" } },
    ]);
    const row = (reason: unknown) => ({ ...change("election", "pap-election:x", "party_ids", ["pap-party:in/inc", "pap-party:in/x"], reason), source: null });
    const reasonOf = () => [...document.querySelectorAll("li p span")].at(0)!;

    await show("ml", [row({ en: "From pap-party:in/inc to pap-party:in/x." })]);
    expect(reasonOf().outerHTML).toBe('<span lang="en">From <span lang="ml">കോൺഗ്രസ്</span> to Party X.</span>');
    cleanup();
    await show("ml", [row({ en: "Not this.", ml: "ഇത് pap-party:in/inc, pap-party:in/x എന്നിവ." })]);
    expect(reasonOf().outerHTML).toBe('<span>ഇത് കോൺഗ്രസ്, <span lang="en">Party X</span> എന്നിവ.</span>');
    cleanup();
    await show("en", [row({ en: "From pap-party:in/inc to pap-party:in/x." })]);
    expect(reasonOf().outerHTML).toBe("<span>From Congress to Party X.</span>");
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
