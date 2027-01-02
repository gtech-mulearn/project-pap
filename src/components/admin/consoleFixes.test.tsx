// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import Link from "next/link";
import { startTransition, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StaffError, type FieldSpec, type KindSpec, type RecordDetail } from "@/lib/staff/client";

/** An address bar that, like Next's router, opens a page in a transition a moment later. */
const nav = vi.hoisted(() => ({ search: "", log: [] as string[], readers: new Set<(search: string) => void>() }));
const api = vi.hoisted(() => ({ staff: vi.fn() }));
vi.mock("next/navigation", async () => {
  const { useState, useEffect, useMemo } = await import("react");
  const go = (to: string) => startTransition(() => nav.readers.forEach((set) => set(to.split("?")[1] ?? "")));
  const router = { push: (to: string) => (nav.log.push(`push ${to}`), go(to)), replace: (to: string) => (nav.log.push(`replace ${to}`), go(to)) };
  return {
    useRouter: () => router,
    usePathname: () => "/admin",
    useSearchParams: () => {
      const [search, set] = useState(nav.search);
      useEffect(() => {
        nav.readers.add(set);
        return () => void nav.readers.delete(set);
      }, []);
      return useMemo(() => new URLSearchParams(search), [search]);
    },
  };
});
vi.mock("@/lib/staff/client", async (original) => ({ ...(await original<typeof import("@/lib/staff/client")>()), staff: api.staff }));
vi.mock("./AdminShell", () => ({ useMe: () => ({ roles: [{ role: "checker" }, { role: "editor" }, { role: "admin" }], pending: [] }) }));
vi.mock("./lazy", () => ({
  BulkAdd: ({ onDone }: { onDone: () => void }) => <button onClick={onDone}>bulk done</button>,
  RecordForm: ({ onSaved }: { onSaved: (id: string, answer: object) => void }) => <button onClick={() => onSaved("new", {})}>one saved</button>,
}));

import { CoverageRegister } from "./CoverageRegister";
import { LeaveGuard, leaving } from "./LeaveGuard";
import { NewRecord } from "./NewRecord";
import { RecordForm } from "./RecordForm";
import { UnverifiedQueue } from "./UnverifiedQueue";
import { setRows } from "./menuState";
import { lastSource, rememberSource } from "./remember";
import { SourceBox, emptySource } from "./SourceBox";

const field = (key: string, required = false): FieldSpec => ({ key, label: key, type: "text", required }) as FieldSpec;
const KIND = { kind: "ward", label: "Ward", can_create: true, fields: [field("name", true), field("local_body_id"), ...["a", "b", "c", "d", "e", "f", "g"].map((k) => field(k))] } as unknown as KindSpec;
const LINK = "https://example.org/order";

let client: QueryClient;
const show = (ui: ReactNode) => render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } });
  localStorage.clear();
  sessionStorage.clear();
  nav.search = "";
  nav.log = [];
  api.staff.mockReset();
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.hasPointerCapture = () => false;
});
afterEach(cleanup);

describe("a form's optional fields", () => {
  it("stay on screen while a filled one is emptied to be typed again", () => {
    api.staff.mockImplementation(async (path: string) => (path === "kinds" ? { kinds: [KIND] } : { rows: [], options: [] }));
    show(<RecordForm kind={KIND} prefill={{ g: "old" }} onSaved={() => {}} />);
    const input = screen.getByDisplayValue("old");
    expect(screen.queryByLabelText(/^f/)).toBeNull();
    fireEvent.change(input, { target: { value: "" } });
    expect(input.isConnected).toBe(true);
  });
});

describe("Save and add another", () => {
  it("leaves no draft of the record just saved, however long its source takes to look up", async () => {
    let found: (v: unknown) => void = () => {};
    let saved = false;
    api.staff.mockImplementation((path: string, init?: { method?: string; check?: boolean }) => {
      if (init?.method === "POST") {
        saved = !init.check;
        return Promise.resolve({ check: !!init.check, saved, id: "w1", values: {} });
      }
      if (saved && path.startsWith("sources?")) return new Promise((r) => (found = r));
      return Promise.resolve(path === "kinds" ? { kinds: [KIND] } : { rows: [], options: [] });
    });
    const onAnother = vi.fn();
    const { container } = show(<RecordForm kind={KIND} onSaved={() => {}} onAnother={onAnother} />);
    const type = (id: string, value: string) => fireEvent.change(container.querySelector(id)!, { target: { value } });
    type("#new-name", "Ward one");
    type("#source-url", LINK);
    for (const box of container.querySelectorAll<HTMLInputElement>("input, textarea")) {
      if (/title/i.test(box.id) && !/ml/.test(box.id)) fireEvent.change(box, { target: { value: "Order" } });
      if (/publisher|issuer/i.test(box.id)) fireEvent.change(box, { target: { value: "State" } });
      if (/reason/i.test(box.id)) fireEvent.change(box, { target: { value: "From the order" } });
    }
    fireEvent.submit(container.querySelector("form")!);
    const another = await screen.findByRole("button", { name: /add another/i });
    for (const tick of document.querySelectorAll<HTMLInputElement>("input[type=checkbox]")) if (!tick.checked) fireEvent.click(tick);
    fireEvent.click(another);
    await waitFor(() => expect(saved).toBe(true));
    await act(async () => void (await new Promise((r) => setTimeout(r, 20))));
    await act(async () => found({ rows: [{ id: "SRC1", label: "Order", values: { url: { value: LINK } } }] }));
    await waitFor(() => expect(onAnother).toHaveBeenCalled());
    expect(screen.queryByText(/unsaved draft/)).toBeNull();
    expect(Object.keys(localStorage).filter((k) => k.includes("draft"))).toEqual([]);
  });
});

describe("two people editing one record (#232)", () => {
  const record = (name: string, claim: string, a = "same") =>
    ({
      id: "W1",
      kind: "ward",
      fields: [
        { ...KIND.fields[0], shown: { value: name, claim_id: claim } },
        { ...field("a"), shown: { value: a, claim_id: `a-${a}` } },
      ],
    }) as unknown as RecordDetail;
  const type = (label: RegExp | string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const sent = () => api.staff.mock.calls.filter(([, init]) => init?.method === "PATCH").map(([, init]) => init.body);

  async function clash() {
    let first = true;
    api.staff.mockImplementation(async (_: string, init?: { method?: string }) => {
      if (init?.method !== "PATCH") return record("Second Person Name", "01a2cb19-new", "theirs too");
      if (!first) return { check: true, saved: false, id: "W1", changed: [] };
      first = false;
      throw new StaffError(409, "changed_meanwhile", "The record changed.", { shown_now: { name: "01a2cb19-new" } });
    });
    const { container } = show(<RecordForm kind={KIND} record={record("Old Name", "01a2cb19-old")} onSaved={() => {}} />);
    type(/^name/, "My Name");
    type(/Why are you changing it/, "Spelling");
    fireEvent.submit(container.querySelector("form")!);
    await screen.findByText(/Somebody changed name from “Old Name” to “Second Person Name” while you were editing/);
    expect(container.textContent).not.toMatch(/01a2cb19|shown_now|\{/);
    return container;
  }

  it("shows the other value, and sends mine over it without typing anything again", async () => {
    const container = await clash();
    fireEvent.click(screen.getByRole("button", { name: "Use mine" }));
    expect(screen.queryByText(/Somebody changed/)).toBeNull();
    fireEvent.submit(container.querySelector("form")!);
    await waitFor(() => expect(sent()).toHaveLength(2));
    // Only my field, against the value it now replaces: their other change is not undone.
    expect(sent()[1]).toEqual({ values: { name: "My Name" }, reason: "Spelling", expected: { name: "01a2cb19-new" } });
  });

  it("keeps theirs, and the reason", async () => {
    await clash();
    fireEvent.click(screen.getByRole("button", { name: "Keep theirs" }));
    expect((screen.getByLabelText(/^name/) as HTMLInputElement).value).toBe("Second Person Name");
    expect((screen.getByLabelText(/Why are you changing it/) as HTMLTextAreaElement).value).toBe("Spelling");
  });
});

describe("the last source", () => {
  it("is offered by its own title when it came from a parent record", async () => {
    rememberSource({ ...emptySource("existing"), id: "SRC1", idLabel: "The source the parent record cites" });
    expect(lastSource()?.idLabel).toBe("");
    api.staff.mockImplementation(async (path: string) =>
      path === "kinds" ? { kinds: [KIND] } : { id: "SRC1", kind: "source_record", label: "Order 12 of 2025", fields: [{ key: "title.en", label: "Title", shown: { value: "Order 12 of 2025" } }] },
    );
    const onChange = vi.fn();
    show(<SourceBox value={emptySource("link")} kind={KIND} editing={false} reason="" onChange={onChange} />);
    fireEvent.click(await screen.findByRole("button", { name: /last source again: Order 12 of 2025/ }));
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ id: "SRC1", idLabel: "Order 12 of 2025" })));
  });
});

describe("leaving with two unsaved forms", () => {
  it("still asks for the page's form after the pop-up's is saved, and asks once", () => {
    const forms = (popup: boolean) => (
      <>
        <LeaveGuard dirty />
        <LeaveGuard dirty={popup} />
        <Link href="/admin/people">People</Link>
      </>
    );
    const { rerender } = render(forms(true));
    fireEvent.click(screen.getByText("People"));
    expect(screen.getAllByText("Leave without saving?")).toHaveLength(1);
    rerender(forms(false));
    const go = vi.fn();
    act(() => leaving(go));
    expect(go).not.toHaveBeenCalled();
    expect(screen.getAllByText("Leave without saving?")).toHaveLength(1);
  });
});

describe("the add page", () => {
  it.each([["bulk done", true], ["one saved", false]])("makes every answer old after a save (%s)", async (button, bulk) => {
    api.staff.mockImplementation(async (path: string) => (path === "kinds" ? { kinds: [KIND] } : { id: "lb", kind: "local_body", label: "Body", fields: [] }));
    client.setQueryData(["staff", "record", "lb", "sections"], { sections: [] });
    show(<NewRecord kind="ward" parentField="local_body_id" parent="lb" bulk={bulk} />);
    fireEvent.click(await screen.findByText(button));
    expect(client.getQueryState(["staff", "record", "lb", "sections"])?.isInvalidated).toBe(true);
  });
});

describe("lists and rows per page", () => {
  it("keeps the rows on screen when To verify shows more at a time", async () => {
    nav.search = "page=6";
    const records = Array.from({ length: 200 }, (_, i) => ({ id: `r${i + 1}`, kind: "ward", label: `Record ${i + 1}`, claims: 1, unverified: 1, fields: [], latest: "2026-12-01" }));
    api.staff.mockImplementation(async (path: string) =>
      path === "kinds" ? { kinds: [KIND] } : path.startsWith("overview") ? Promise.reject(new Error("no counts")) : path.startsWith("unverified") ? { total: 200, more: false, records, by_kind: [] } : { id: path, kind: "ward", label: "R", fields: [], rows: [], total: 0 },
    );
    show(<UnverifiedQueue kind="" />);
    const picker = await screen.findByLabelText("Rows per page");
    fireEvent.keyDown(picker, { key: "Enter" });
    fireEvent.click(picker);
    fireEvent.click(await screen.findByRole("option", { name: "50" }));
    await screen.findByText(/^51–100 of 200/);
    expect(nav.log).toEqual(["push /admin/queue?page=2"]);
  });

  it("opens the last page of the coverage register when the address is past it", async () => {
    nav.search = "page=20";
    setRows(100);
    api.staff.mockImplementation(async (path: string) => {
      if (path === "kinds") return { kinds: [KIND] };
      const page = Number(new URLSearchParams(path.split("?")[1]).get("page") ?? 1);
      const coded = { code: "current", label: "Current" };
      const places = page > 3 ? [] : [{ id: "p1", label: "Alangad", level: { code: "ward", label: "Ward" }, cells: {} }];
      return { period: coded, periods: [coded], datasets: [], states: [], summary: [], total: 201, page, pages: 3, places };
    });
    show(<CoverageRegister />);
    await screen.findAllByText("Alangad");
    expect(nav.log).toEqual(["replace /admin/coverage?page=3"]);
  });
});
