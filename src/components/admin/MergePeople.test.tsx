// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const t = vi.hoisted(() => ({ staff: vi.fn(), push: vi.fn(), search: "", role: "editor" }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: t.push, replace: t.push }), useSearchParams: () => new URLSearchParams(t.search), usePathname: () => "/admin/merges" }));
vi.mock("@/lib/staff/client", async (original) => ({ ...(await original<typeof import("@/lib/staff/client")>()), staff: t.staff }));
vi.mock("./AdminShell", () => ({ useMe: () => ({ roles: [{ role: t.role }], pending: [] }) }));

import { StaffError } from "@/lib/staff/client";
import { MergePeople } from "./MergePeople";
import { PeopleList } from "./PeopleList";

type Init = { method?: string; body?: Record<string, unknown>; check?: boolean };
const NAMES: Record<string, string> = { A: "P Rajeeve", B: "P Rajeev", C: "P Rajeev" };
const person = (id: string, merged_from: { id: string; label: string }[] = []) => ({
  published: true,
  completeness: { filled: 1, counted: 1, missing: [] },
  record: { id, label: NAMES[id], merged_into: null, values: {} },
  sections: [],
  affidavits: [],
  external_ids: [],
  merges: { merged_into: null, merged_from },
  verification: { verified: 0, not_verified: 0, waiting: [] },
});
const queue = { items: [{ id: "case1", people: [{ id: "B", name: "P Rajeev" }, { id: "A", name: "P Rajeeve" }], queued_at: "2026-12-18", signals: ["same_name"] }] };
let answers: Record<string, unknown>;
const writes = () => t.staff.mock.calls.filter(([, init]) => (init as Init)?.method).map(([path, init]) => [path, (init as Init).body, !!(init as Init).check]);

const show = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
async function confirm(label: string) {
  fireEvent.change(await screen.findByLabelText("Reason (required)"), { target: { value: "Same father in both affidavits" } });
  fireEvent.click(screen.getByRole("button", { name: "Preview" }));
  fireEvent.click(await screen.findByLabelText("I have checked this change."));
  fireEvent.click(screen.getByRole("button", { name: `Confirm: ${label}` }));
}

beforeEach(() => {
  t.search = "keep=A&from=B";
  t.role = "editor";
  t.push.mockReset();
  answers = { "people/A": person("A"), "people/B": person("B"), "merge-queue": { items: [] } };
  t.staff.mockReset().mockImplementation(async (path: string, init?: Init) => {
    if (init?.method) return { effects: [{ code: "redirects", message: "The old page leads to the person kept." }] };
    return answers[path] ?? Promise.reject(new StaffError(404, "not_found", `No ${path}`, null));
  });
});
afterEach(cleanup);

describe("merging two picked people", () => {
  it("previews, then merges the duplicate into the person to keep", async () => {
    show(<MergePeople />);
    const merge = screen.getByRole("button", { name: "Merge" });
    await waitFor(() => expect(merge.hasAttribute("disabled")).toBe(false));
    fireEvent.click(merge);
    await confirm("merge");
    const body = { from_person_id: "B", into_person_id: "A", reason: "Same father in both affidavits" };
    await waitFor(() => expect(writes()).toEqual([["merges", body, true], ["merges", body, false]]));
    await waitFor(() => expect(t.push).toHaveBeenCalledWith("/admin/people?id=A"));
  });

  it("saves nothing and says why when the server refuses the preview", async () => {
    t.staff.mockImplementation(async (path: string, init?: Init) =>
      init?.method ? Promise.reject(new StaffError(409, "would_clash", "Both stood in one contest.", null)) : answers[path],
    );
    show(<MergePeople />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Merge" }).hasAttribute("disabled")).toBe(false));
    fireEvent.click(screen.getByRole("button", { name: "Merge" }));
    fireEvent.change(await screen.findByLabelText("Reason (required)"), { target: { value: "x" } });
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));
    await screen.findByText("Both stood in one contest.");
    expect(writes().every(([, , check]) => check)).toBe(true);
    expect(screen.queryByRole("button", { name: /^Confirm/ })).toBeNull();
  });

  it("does not offer to merge a person with their own old ID", async () => {
    answers["people/B"] = { ...person("A"), redirected_from: "B" };
    show(<MergePeople />);
    await screen.findByText(/Both choices are the same person/);
    expect(screen.getByRole("button", { name: "Merge" }).hasAttribute("disabled")).toBe(true);
  });
});

describe("possible duplicates", () => {
  it.each([
    [/^Same person/, "merge", { resolution: "match_existing", person_id: "A" }],
    [/^Different people/, "keep both", { resolution: "mint_new" }],
    [/^The question is wrong/, "close the question", { resolution: "reject" }],
  ])("sends the decision %s", async (choice, label, body) => {
    t.search = "";
    answers["merge-queue"] = queue;
    show(<MergePeople />);
    fireEvent.click(await screen.findByRole("button", { name: "Compare P Rajeev" }));
    fireEvent.click(await screen.findByLabelText(choice));
    await confirm(label);
    await waitFor(() => expect(writes().at(-1)).toEqual(["merge-queue/case1/resolve", { ...body, reason: "Same father in both affidavits" }, false]));
  });

  it("lets other roles read the cases, not decide them", async () => {
    t.role = "checker";
    answers["merge-queue"] = queue;
    show(<MergePeople />);
    await screen.findByText("P Rajeeve");
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("undoing a merge", () => {
  it("is offered only for a merge that still stands, by its own ID", async () => {
    answers["people/A"] = person("A", [{ id: "B", label: "P Rajeev" }]);
    answers["merges?person=A"] = {
      merges: [
        { id: "m3", action: "merge", from: "B", into: "A", reverses: null },
        { id: "m2", action: "reverse", from: "B", into: "A", reverses: "m1" },
        { id: "m1", action: "merge", from: "B", into: "A", reverses: null },
      ],
    };
    show(<PeopleList id="A" search={{ q: "", view: "", sort: "", page: 1 }} />);
    fireEvent.click(await screen.findByRole("button", { name: "Undo the merge of P Rajeev" }));
    await confirm("undo the merge");
    await waitFor(() => expect(writes().at(-1)).toEqual(["merges/m3/reverse", { reason: "Same father in both affidavits" }, false]));
  });
});
