// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const staff = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams(), usePathname: () => "/admin" }));
vi.mock("@/lib/staff/client", async (original) => ({ ...(await original<typeof import("@/lib/staff/client")>()), staff }));
vi.mock("./AdminShell", () => ({ useMe: () => ({ roles: [{ role: "editor" }], pending: [] }) }));

import { CsvTransfer } from "./CsvTransfer";

const report = {
  rows: 2, saved: false, unchanged: [], problems: [], unknown_columns: [], duplicates: [{ row: 6, same_as_row: 5 }],
  added: [{ row: 5, id: "x", label: "Test Person", changes: [{ field: "name.en", label: "Name", before: null, after: "Test Person" }] }],
  changed: [{ row: 4, id: "pap-person:1", label: "Old Person", fields: ["title"], changes: [{ field: "title", label: "Title", before: "Mr.", after: "Dr." }] }],
};

beforeEach(() => {
  staff.mockReset().mockImplementation(async (path: string, init?: { check?: boolean }) => (path === "kinds" ? { kinds: [] } : { ...report, saved: !init?.check }));
});
afterEach(cleanup);

it("offers both templates, shows before and after, and saves only after the second confirmation", async () => {
  render(<QueryClientProvider client={new QueryClient()}><CsvTransfer kind="person" filters={new URLSearchParams()} canImport /></QueryClientProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Import" }));
  expect(screen.getByRole("link", { name: "Excel template" }).getAttribute("href")).toBe("/api/staff/kinds/person/import-template?as=xlsx");
  expect(screen.getByRole("link", { name: "CSV template" }).getAttribute("href")).toBe("/api/staff/kinds/person/import-template?as=csv");
  fireEvent.change(screen.getByLabelText(/Choose your filled file/), { target: { files: [new File(["x"], "people.xlsx")] } });
  fireEvent.change(screen.getByLabelText("Reason (required)"), { target: { value: "New list" } });
  fireEvent.click(screen.getByRole("button", { name: "Preview" }));

  expect(await screen.findByText("Mr.")).toBeTruthy();
  expect(screen.getByText("Dr.")).toBeTruthy();
  expect(screen.getByText(/row 6 is the same record as row 5/)).toBeTruthy();
  const sent = () => staff.mock.calls.filter(([, i]) => i?.method === "POST").map(([, i]) => i.check);
  expect(screen.queryByRole("button", { name: "Import" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Approve and continue" }));
  expect(screen.getByText(/1 record will be added and 1 changed: 2 in total/)).toBeTruthy();
  expect(sent()).toEqual([true]);
  fireEvent.click(screen.getByRole("button", { name: "Import" }));
  await waitFor(() => expect(sent()).toEqual([true, false]));
  expect(await screen.findByText(/Imported\./)).toBeTruthy();
});
