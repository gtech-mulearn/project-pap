// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { StaffAccounts } from "./StaffAccounts";

vi.mock("./AdminShell", () => ({ useMe: () => ({ id: "u1", display_name: "Test Reviewer", roles: [], pending: [] }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));

afterEach(cleanup);

it("has a main heading when the signed-in person may not manage accounts (#234)", () => {
  render(<StaffAccounts filters={{ q: "", role: "", status: "", page: 1 }} />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Staff accounts"]);
  expect(screen.getByText("Staff accounts can be managed by admins only.")).toBeTruthy();
});
