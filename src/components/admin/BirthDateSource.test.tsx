// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FieldSpec, KindSpec, RecordDetail } from "@/lib/staff/client";

const api = vi.hoisted(() => ({ staff: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, replace: () => {} }), usePathname: () => "/admin", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/lib/staff/client", async (original) => ({ ...(await original<typeof import("@/lib/staff/client")>()), staff: api.staff }));
vi.mock("./AdminShell", () => ({ useMe: () => ({ roles: [{ role: "editor" }], pending: [] }) }));

import { RecordForm } from "./RecordForm";

const NAME = { key: "name.en", label: "Name (English)", type: "text", required: true } as FieldSpec;
const BORN = { key: "birth_date", label: "Date of birth (MP and MLA only)", type: "date", required: false } as FieldSpec;
const PERSON = { kind: "person", label: "Person", can_create: true, fields: [NAME, BORN] } as unknown as KindSpec;
const record = (born?: string) =>
  ({ id: "P1", kind: "person", fields: [{ ...NAME, shown: { value: "Test Member", claim_id: "c1" } }, { ...BORN, shown: born ? { value: born, claim_id: "c2" } : null }] }) as unknown as RecordDetail;

const SEAT = "ocd-division/country:in/state:kl/delimitation:2008/ac:83";
const term = (role: string, withdrawn = false) => ({ kind: "office_term", rows: [{ id: "T1", label: null, withdrawn, values: { post_id: { value: `pap-post:${SEAT}#${role}` } } }] });
const affidavit = (id: string, sources: string[], withdrawn = false) => ({ id, label: null, withdrawn, values: Object.fromEntries(sources.map((s, i) => [`f${i}`, { value: 1, source: s }])) });
const source = (id: string, title: string, type: string, url = "https://example.org/x") => ({
  id: `pap-src:link:${id}`,
  withdrawn: false,
  fields: [
    { key: "title.en", type: "text", shown: { value: title } },
    { key: "url", type: "url", shown: { value: url } },
    { key: "record_type_code", type: "code", shown: { value: type } },
  ],
});
const SOURCES: Record<string, unknown> = {
  aff2026: source("aff2026", "Affidavit 2026", "affidavit_form_26"),
  aff2021: source("aff2021", "Affidavit 2021", "affidavit_form_26"),
  profile: source("profile", "Assembly profile", "member_profile", "https://www.niyamasabha.org/codes/m1.pdf"),
  sansad: source("sansad", "Sansad profile", "member_profile", "https://sansad.in/api_ls/member/1"),
  sec: source("sec", "Ward member record", "member_profile", "https://www.sec.kerala.gov.in/view/1"),
  fake: source("fake", "Copied profile", "member_profile", "https://example.org/niyamasabha.org/m1"),
  results: source("results", "Results page", "result_sheet"),
};

function serve(person: object | Error) {
  api.staff.mockImplementation(async (path: string, init?: { method?: string }) => {
    if (init?.method === "PATCH") return { check: true, saved: false, id: "P1", changed: [] };
    if (path.startsWith("people/")) {
      if (person instanceof Error) throw person;
      return { affidavits: [], record: { id: "P1", label: null }, merges: { merged_into: null, merged_from: [] }, ...person };
    }
    const found = Object.entries(SOURCES).find(([id]) => path === `records/${id}`);
    if (found) return found[1];
    return path === "kinds" ? { kinds: [PERSON] } : { rows: [], options: [] };
  });
}
const show = (rec?: RecordDetail) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RecordForm kind={PERSON} record={rec} onSaved={() => {}} />
    </QueryClientProvider>,
  );
const born = () => screen.queryByLabelText(/^Date of birth/);
const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const asked = (start: string) => api.staff.mock.calls.filter(([path]) => String(path).startsWith(start));

beforeEach(() => {
  localStorage.clear();
  api.staff.mockReset();
  Element.prototype.scrollIntoView = () => {};
});
afterEach(cleanup);

describe("the date of birth field", () => {
  it.each(["mp", "mla"])("is on the edit form of a person with an %s term", async (role) => {
    serve({ sections: [term(role)] });
    show(record());
    await waitFor(() => expect(born()).not.toBeNull());
    expect(screen.queryByRole("group", { name: "Source of the date of birth" })).toBeNull();
  });

  it.each([
    ["a councillor", term("councillor")],
    ["a minister with no seat on record", term("minister")],
    ["a person whose MLA term was withdrawn", term("mla", true)],
  ])("is not shown for %s", async (_, section) => {
    serve({ sections: [section] });
    show(record());
    await waitFor(() => expect(asked("people/")).toHaveLength(1));
    await new Promise((r) => setTimeout(r, 20));
    expect(born()).toBeNull();
  });

  it("is not on the form that adds a person", async () => {
    serve({ sections: [] });
    show();
    await screen.findByLabelText(/^Name/);
    expect(born()).toBeNull();
    expect(asked("people/")).toHaveLength(0);
  });

  it("stays where a date is stored already, or when the person cannot be read", async () => {
    serve({ sections: [term("councillor")] });
    show(record("1970-03-31"));
    expect((born() as HTMLInputElement).value).toBe("31-03-1970");
    cleanup();
    serve(new Error("offline"));
    show(record());
    await waitFor(() => expect(born()).not.toBeNull());
  });
});

describe("the source of a date of birth", () => {
  it("can be one of the person's own affidavits, picked with one click", async () => {
    serve({ sections: [term("mla")], affidavits: [affidavit("A1", ["aff2026", "aff2026", "results"]), affidavit("A2", ["aff2021"]), affidavit("A3", ["gone"], true)] });
    const { container } = show(record());
    await waitFor(() => expect(born()).not.toBeNull());
    type(/^Date of birth/, "31-03-1970");
    const pick = await screen.findByRole("button", { name: "Use: Affidavit 2026" });
    expect(screen.getByRole("button", { name: "Use: Affidavit 2021" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Results page/ })).toBeNull();
    fireEvent.click(pick);
    expect(screen.getByRole("button", { name: "Using: Affidavit 2026" }).getAttribute("aria-pressed")).toBe("true");
    type(/Why are you changing it/, "From the affidavit");
    fireEvent.submit(container.querySelector("form")!);
    await waitFor(() => expect(asked("records/P1").filter(([, init]) => init?.method === "PATCH")).toHaveLength(1));
    const [, init] = asked("records/P1").find(([, i]) => i?.method === "PATCH")!;
    expect(init.body).toEqual({ values: { birth_date: "1970-03-31" }, reason: "From the affidavit", source: { id: "aff2026" }, expected: {} });
  });

  it("can be their member profile on the Lok Sabha or Assembly site, and no other profile", async () => {
    const link = { kind: "person_link", rows: ["profile", "sec", "fake"].map((s) => ({ id: s, label: null, values: { url: { value: "x", source: s } } })) };
    serve({ sections: [term("mla"), link], record: { id: "P1", label: null, values: { gender_code: { value: "x", source: "sansad" } } } });
    show(record());
    await waitFor(() => expect(born()).not.toBeNull());
    type(/^Date of birth/, "31-03-1970");
    await screen.findByRole("button", { name: "Use: Assembly profile" });
    expect(screen.getAllByRole("button", { name: /^Use: / }).map((b) => b.textContent)).toEqual(["Use: Sansad profile", "Use: Assembly profile"]);
  });

  it("asks to save the date by itself when another field changed too", async () => {
    serve({ sections: [term("mp")], affidavits: [affidavit("A1", ["aff2026"])] });
    show(record());
    await waitFor(() => expect(born()).not.toBeNull());
    type(/^Date of birth/, "31-03-1970");
    expect(screen.queryByText("Save the date of birth by itself.")).toBeNull();
    type(/^Name/, "Test Member B");
    expect(screen.getByText(/Name \(English\) would cite this document too/)).toBeTruthy();
  });

  it("says so when no such document is on record", async () => {
    serve({ sections: [term("mla")] });
    show(record());
    await waitFor(() => expect(born()).not.toBeNull());
    type(/^Date of birth/, "31-03-1970");
    expect(screen.getByText(/No affidavit or member profile is cited/)).toBeTruthy();
  });
});
