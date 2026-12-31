// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const t = vi.hoisted(() => ({ staff: vi.fn(), push: vi.fn(), role: "admin" }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: t.push }), useSearchParams: () => new URLSearchParams(), usePathname: () => "/admin/map-shapes" }));
vi.mock("@/lib/staff/client", async (original) => ({ ...(await original<typeof import("@/lib/staff/client")>()), staff: t.staff }));
vi.mock("./AdminShell", () => ({ useMe: () => ({ roles: [{ role: t.role }], pending: [] }) }));

import { StaffError } from "@/lib/staff/client";
import { MapSettings } from "./MapSettings";
import { MapShapes } from "./MapShapes";
import { MapUploadView } from "./MapUploadView";

type Init = { method?: string; body?: unknown; check?: boolean };
const setting = (code: string, value: unknown) => ({ code, label: code === "enabled" ? "Map" : code, value, changed_at: null, changed_by: null, reason: null });
const settings = (more: { enabled?: boolean; version?: string; shapes?: number } = {}) => ({
  version: more.version ?? "v1",
  settings: [
    setting("enabled", more.enabled ?? false),
    setting("levels", ["ac", "local_body", "ward"]),
    setting("background", "none"),
    setting("use_location", true),
    setting("pin_search", false),
    setting("start_place", null),
    setting("notice", { en: "Provisional", ml: "താൽക്കാലികം" }),
  ],
  choices: { levels: ["ac", "local_body", "ward"], backgrounds: [{ code: "none", label: "No background", set_up: true }, { code: "own_streets", label: "Our own street map", set_up: false }] },
  places_with_a_shape: more.shapes ?? 7,
  places_with_hidden_shapes: 0,
  pin_coverage: { pin_codes: 0, wards_with_a_pin: 0, wards: 787 },
});
const warnings = [
  { code: "rows_left_out", field: null, message: "1 shape(s) of the file are left out.", needs_accepting: true },
  { code: "name_differs", field: null, message: "1 name(s) in the file differ.", needs_accepting: true },
];
const upload = (status = "waiting") => ({
  id: "u1", level: "ward", version_key: "ksmart-2025", version_on: null, is_provisional: true,
  source: { id: "abc", title: { en: "K-SMART ward map" }, publishable: true },
  file_name: "wards.geojson", reason: { en: "First" }, uploaded_at: "2026-12-31T05:00:00Z", uploaded_by: "Test Editor",
  status, decided_at: null, decided_by: null, decision_reason: null,
  counts: { read: 2, ready: 1, same: 0, refused: 1 },
  problems: [{ row: 2, label: "Ward 9", place: null, code: "unknown_place", message: "No ward of 2025 has this ID.", refused: true }],
  warnings,
});
const layer = { features: [] };

let answers: Record<string, unknown>;
let write: (path: string, init: Init) => unknown;
const writes = () => t.staff.mock.calls.filter(([, i]) => (i as Init)?.method).map(([path, i]) => [path, (i as Init).body, !!(i as Init).check]);
const show = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });
async function preview(reason: string) {
  fireEvent.change(await screen.findByLabelText("Reason (required)"), { target: { value: reason } });
  fireEvent.click(button("Preview"));
}

beforeEach(() => {
  t.role = "admin";
  t.push.mockReset();
  answers = { "settings/map": settings(), kinds: { kinds: [] }, "map-uploads?limit=25&offset=0": { uploads: [], next_offset: null }, "map-uploads/u1": upload(), "map-uploads/u1/shapes?limit=500&offset=0": { new: layer, shown_now: layer, next_offset: null } };
  write = () => ({});
  t.staff.mockReset().mockImplementation(async (path: string, init?: Init) => {
    if (init?.method) return write(path, init);
    return answers[path] ?? Promise.reject(new StaffError(404, "not_found", `No ${path}`, null));
  });
});
afterEach(cleanup);

describe("map settings", () => {
  const SWITCH = "Show the map to readers";
  it("turns the map on after a preview, sending only the change and the version read", async () => {
    show(<MapSettings />);
    fireEvent.click(await screen.findByLabelText(SWITCH));
    fireEvent.click(button("Review changes"));
    await preview("Shapes checked");
    fireEvent.click(await screen.findByLabelText("I have checked this change."));
    expect(screen.getByText(/Off → On/)).toBeTruthy();
    fireEvent.click(button("Confirm: save the settings"));
    const body = { version: "v1", reason: "Shapes checked", settings: { enabled: true } };
    await waitFor(() => expect(writes()).toEqual([["settings/map", body, true], ["settings/map", body, false]]));
  });

  it("keeps the change and says so when someone else was first", async () => {
    write = () => {
      answers["settings/map"] = settings({ version: "v2" });
      throw new StaffError(409, "changed_meanwhile", "Reload", null);
    };
    show(<MapSettings />);
    fireEvent.click(await screen.findByLabelText(SWITCH));
    fireEvent.click(button("Review changes"));
    await preview("Shapes checked");
    expect(await screen.findByText(/Someone else changed the map settings/)).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>(SWITCH).checked).toBe(true);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("cannot be turned on without shapes, nor PIN search without PIN codes", async () => {
    answers["settings/map"] = settings({ shapes: 0 });
    show(<MapSettings />);
    expect((await screen.findByLabelText<HTMLInputElement>(SWITCH)).disabled).toBe(true);
    expect(screen.getByLabelText<HTMLInputElement>("Let readers find their ward by PIN code").disabled).toBe(true);
    expect(screen.getByLabelText<HTMLInputElement>(/Our own street map/).disabled).toBe(true);
  });

  it("shows an editor the settings without a way to change them", async () => {
    t.role = "editor";
    show(<MapSettings />);
    expect((await screen.findByLabelText(SWITCH)).closest("fieldset")!.disabled).toBe(true);
    expect(screen.queryByRole("button", { name: "Review changes" })).toBeNull();
  });
});

describe("one upload", () => {
  it("is published only once each warning is ticked", async () => {
    write = () => ({ warnings });
    show(<MapUploadView id="u1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Publish" }));
    await preview("Checked");
    fireEvent.click(await screen.findByLabelText(warnings[0].message));
    expect(button("Confirm: publish").disabled).toBe(true);
    fireEvent.click(screen.getByLabelText(warnings[1].message));
    fireEvent.click(button("Confirm: publish"));
    await waitFor(() =>
      expect(writes()).toEqual([
        ["map-uploads/u1/publish", { reason: "Checked" }, true],
        ["map-uploads/u1/publish", { reason: "Checked", accept_warnings: ["rows_left_out", "name_differs"] }, false],
      ]),
    );
  });

  it("says what taking it back does before it is done", async () => {
    answers["map-uploads/u1"] = upload("published");
    write = () => ({ warnings: [], effect: { earlier_shape_shown: 0, no_shape: 31, unchanged: 0 } });
    show(<MapUploadView id="u1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Take back" }));
    await preview("Wrong file");
    expect(await screen.findByText("31 places will have no shape.")).toBeTruthy();
    expect(button("Confirm: take back").disabled).toBe(true);
  });

  it("offers an editor no way to publish", async () => {
    t.role = "editor";
    show(<MapUploadView id="u1" />);
    expect(await screen.findByText(/Only an admin can publish/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Publish" })).toBeNull();
  });
});

describe("the upload form", () => {
  it("is for editors only, and asks for the file first", async () => {
    show(<MapShapes />);
    fireEvent.click(await screen.findByRole("button", { name: "Upload shapes" }));
    fireEvent.click(button("Check the file"));
    expect(screen.getByRole("alert").textContent).toBe("Choose the GeoJSON file.");
    expect(writes()).toEqual([]);
    cleanup();
    t.role = "checker";
    show(<MapShapes />);
    expect(await screen.findByText("No shapes uploaded yet")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Upload shapes" })).toBeNull();
  });
});
