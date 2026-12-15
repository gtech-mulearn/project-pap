// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PersonOverview } from "@/lib/person";
import { headFixture } from "@/lib/person/person.fixture";

const overview = vi.hoisted(() => ({ data: null as PersonOverview | null }));
vi.mock("@/hooks", () => ({ usePersonOverview: () => overview }));
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: vi.fn() }) }));

const { LocalHeadView } = await import("./LocalHeadView");

afterEach(cleanup);

describe("LocalHeadView", () => {
  it("shows a mayor's one page: crumbs, no tabs, the SEC declaration note and the office card", () => {
    overview.data = {
      ...headFixture,
      level: "mayor",
      seat: { name: { en: "Kochi Corporation", ml: "കൊച്ചി കോർപ്പറേഷൻ" }, slug: "kochi-corporation" },
      mla: null,
    };
    render(<LocalHeadView lang="en" slug="x" />);
    expect(screen.getByRole("heading", { level: 1, name: "Jamal Manakkadan" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Kochi Corporation" }).getAttribute("href")).toBe("/place/kochi-corporation");
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.queryByRole("link", { name: /Manifesto/ })).toBeNull();
    expect(screen.getByText(/State Election Commission has not been added yet/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Mayor, Kochi Corporation" })).toBeTruthy();
    expect(screen.getByText("Corporation council · elected by the councillors, 2025")).toBeTruthy();
    expect(screen.getByText("Heads the Kochi Corporation council and chairs its meetings")).toBeTruthy();
  });

  it("gives a president's card only its title, as Figma 15c does", () => {
    overview.data = { ...headFixture, level: "president" };
    render(<LocalHeadView lang="ml" slug="x" />);
    expect(screen.getByRole("heading", { name: "പ്രസിഡന്റ്, Kalamassery Municipality" })).toBeTruthy();
    expect(screen.queryByText("ഈ പദവിയുടെ ചുമതലകൾ")).toBeNull();
  });
});
