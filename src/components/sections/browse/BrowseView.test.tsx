// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { BrowsePage } from "@/lib/browse";
import { BrowseView } from "./BrowseView";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/components/reader", () => ({ ReaderLinks: () => null }));
vi.mock("@/lib/api/services", () => ({}));

afterEach(cleanup);

it("keeps a row's Source link inside its card, beside the row's own link (#237)", () => {
  const same = (text: string) => ({ en: text, ml: text });
  const link = { id: "w", icon: "building" as const, title: same("Road work"), caption: same("In progress"), href: "/projects/w" };
  const browse: BrowsePage = { category: "money", filters: [], rows: [{ link, source: "abc123def456" }], total: 1, totalKey: "browse.count_money", page: 1, pages: 1 };
  render(<BrowseView lang="en" browse={browse} />);
  const source = screen.getByRole("link", { name: "Source: Road work" });
  const card = source.closest("li")!;
  expect(card.className).toMatch(/\bborder\b.*\bbg-card\b/);
  expect(card.contains(screen.getByRole("link", { name: /In progress/ }))).toBe(true);
  expect(source.parentElement?.closest("a")).toBeNull(); // a link never holds another
});
