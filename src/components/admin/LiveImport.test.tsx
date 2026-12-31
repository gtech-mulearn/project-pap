// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const t = vi.hoisted(() => ({ staff: vi.fn(), role: "admin" }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams(), usePathname: () => "/admin/live-import" }));
vi.mock("@/lib/staff/client", async (original) => ({ ...(await original<typeof import("@/lib/staff/client")>()), staff: t.staff }));
vi.mock("./AdminShell", () => ({ useMe: () => ({ roles: [{ role: t.role }], pending: [] }) }));

import { StaffError } from "@/lib/staff/client";
import { progressCount, stepOf, type LiveRecord, type LiveRun, type RunState } from "./liveData";
import { LiveImport } from "./LiveImport";

const sheet = { code: "main", name: "Test sheet", url: "https://example.org/sheet" };
const summary = { fetched: 5, valid: 4, new: 1, updated: 2, unchanged: 1, rejected: 1, to_import: 3, duplicates: 0, missing: 1, missing_fields: 0, warnings: 0, values_added: 3, values_changed: 2 };
const run = (state: RunState, more: Partial<LiveRun> = {}): LiveRun => ({
  id: "r1", state, sheet, started_by: { id: "u1", name: "Test Admin" }, started_at: "2026-12-31T05:00:00Z", fetched_at: "2026-12-31T05:00:05Z", finished_at: null,
  progress: null, problem: null, problem_code: null, summary: null, report: null, digest: null, approval: null, can_approve: false, ...more,
});
const ready = (more: Partial<LiveRun> = {}) => run("ready", { summary, digest: "d1", can_approve: true, report: { tabs: [{ tab: "Works", fetched: 5, new: 1, updated: 2, unchanged: 1, rejected: 1 }], notices: [], existing_duplicates: [] }, ...more });
const record = (more: Partial<LiveRecord>): LiveRecord => ({ tab: "Works", row: 4, row_key: "WORK-0001", label: "Test road", outcome: "updated", record: null, changes: [], problems: [], duplicate: false, duplicate_of: [], missing_field: false, ...more });
const RECORDS: Record<string, LiveRecord[]> = {
  updated: [record({ changes: [{ field: "amount_paise", label: "Amount", before: 100000, before_label: "₹1,000", after: 200000, after_label: "₹2,000" }] })],
  rejected: [record({ row: 5, label: "Broken road", outcome: "rejected", problems: [{ severity: "left_out", heading: "Missing information", cell: "C5", column_label: "Title", problem: "The title is empty.", fix: "Fill it in." }] })],
};

let current: LiveRun | null;
let post: (path: string, body: unknown) => unknown;
const posts = () => t.staff.mock.calls.filter(([, i]) => i?.method === "POST").map(([path, i]) => [path, i.body]);
const show = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><LiveImport /></QueryClientProvider>);
const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {}; // jsdom has none
  t.role = "admin";
  current = null;
  post = () => run("loading");
  t.staff.mockReset().mockImplementation(async (path: string, init?: { method?: string; body?: unknown }) => {
    if (init?.method === "POST") return (current = post(path, init.body) as LiveRun);
    if (path === "live-sheets") return { sheets: [sheet], current };
    if (path.startsWith("live-imports?")) return { imports: [], total: 0 };
    const view = /records\?view=(\w+)/.exec(path)?.[1];
    if (view) return { records: RECORDS[view] ?? [], total: RECORDS[view]?.length ?? 0 };
    if (path === "live-imports/r1") return current;
    throw new StaffError(404, "not_found", `No ${path}`, null);
  });
});
afterEach(cleanup);

describe("live data import", () => {
  it("is for admins only, and asks the server nothing for others", () => {
    t.role = "editor";
    show();
    expect(screen.getByText("Only an admin can import live data")).toBeTruthy();
    expect(t.staff).not.toHaveBeenCalled();
  });

  it("loads on the button and shows the status bar", async () => {
    post = () => run("loading", { progress: { stage: "comparing", label: "Comparing with the database", percent: 40, done: 340, total: 800, tab: "Works" } });
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Load data" }));
    const bar = await screen.findByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBe("40");
    expect(screen.getByText("340 of 800 rows, tab Works")).toBeTruthy();
    expect(posts()).toEqual([["live-sheets/main/load", undefined]]);
    expect(button("Working…").disabled).toBe(true);
  });

  it("shows the values side by side, and why a record is left out", async () => {
    current = ready();
    show();
    fireEvent.click(await screen.findByRole("button", { name: /^Updated/ }));
    expect(await screen.findByText("₹1,000")).toBeTruthy();
    expect(screen.getByText("₹2,000")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /^Invalid/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Show details of Broken road" }));
    expect(screen.getByText("The title is empty.")).toBeTruthy();
    expect(screen.getByText("How to fix: Fill it in.")).toBeTruthy();
  });

  it("saves only after both confirmations, with the token of the first", async () => {
    current = ready();
    post = (path) =>
      path.endsWith("/approve")
        ? { ...ready(), state: "approved", confirm_token: "tok", final: { to_insert: 1, to_update: 2, total_affected: 3, left_out: 1, tabs: [] } }
        : run("importing");
    show();
    const approve = await screen.findByRole<HTMLButtonElement>("button", { name: "Approve and continue" });
    expect(approve.disabled).toBe(true);
    fireEvent.click(screen.getByLabelText(/I have reviewed/));
    fireEvent.click(approve);
    const box = within(await screen.findByRole("dialog"));
    expect(posts()).toEqual([["live-imports/r1/approve", { digest: "d1" }]]);
    const save = box.getByRole<HTMLButtonElement>("button", { name: "Import 3 records" });
    expect(save.disabled).toBe(true);
    fireEvent.click(box.getByLabelText(/Yes, change 3 records/));
    fireEvent.click(save);
    await waitFor(() => expect(posts()[1]).toEqual(["live-imports/r1/import", { confirm_token: "tok" }]));
    expect(await screen.findByText("Importing into the database")).toBeTruthy();
  });

  it("offers no approval when nothing is new, and says when nothing was saved", async () => {
    current = ready({ can_approve: false, summary: { ...summary, new: 0, updated: 0, to_import: 0, rejected: 0 } });
    show();
    expect(await screen.findByText(/There is nothing to import/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Approve and continue" })).toBeNull();
    cleanup();
    current = run("failed", { problem: "The spreadsheet is not shared." });
    show();
    expect((await screen.findByRole("alert")).textContent).toContain("The spreadsheet is not shared.");
  });
});

describe("liveData", () => {
  it("knows the step of a run", () => {
    expect([stepOf(null, false), stepOf(ready(), false), stepOf(ready(), true), stepOf(run("importing"), false), stepOf(run("imported"), false)]).toEqual([0, 1, 2, 2, 3]);
  });
  it("counts rows but not downloaded bytes", () => {
    const p = { stage: "reading", label: "", percent: 1, done: 12000, total: 150000, tab: null };
    expect(progressCount(p)).toBe("12,000 of 1,50,000 rows");
    expect(progressCount({ ...p, stage: "fetching" })).toBeNull();
  });
});
