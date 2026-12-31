// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PersonOverview } from "@/lib/person";
import { councillorFixture, headFixture } from "@/lib/person/person.fixture";

const overview = vi.hoisted(() => ({ data: null as PersonOverview | null }));
vi.mock("@/hooks", () => ({ usePersonOverview: () => overview }));
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/reader", () => ({ FeedbackLink: () => null, ReaderLinks: () => null }));

const { LocalOfficeView } = await import("./LocalOfficeView");

afterEach(cleanup);

describe("LocalOfficeView", () => {
  it("shows a mayor's one page: crumbs, no tabs, the SEC declaration note and the office card", () => {
    overview.data = {
      ...headFixture,
      level: "mayor",
      seat: { name: { en: "Kochi Corporation", ml: "കൊച്ചി കോർപ്പറേഷൻ" }, slug: "kochi-corporation" },
      wardSlug: "kochi-corporation-2025-ward-40",
      mla: null,
    };
    render(<LocalOfficeView lang="en" slug="x" elections={[]} declaration={null} />);
    expect(screen.getByRole("heading", { level: 1, name: "Jamal Manakkadan" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Kochi Corporation" }).getAttribute("href")).toBe("/place/kochi-corporation");
    // A head's own ward is linked from their page (issue #66): it is often the ward's only link.
    expect(screen.getByRole("link", { name: "Ward 40" }).getAttribute("href")).toBe("/ward/kochi-corporation-2025-ward-40");
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.queryByRole("link", { name: /Manifesto/ })).toBeNull();
    expect(screen.getByText(/State Election Commission has not been added yet/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Mayor, Kochi Corporation" })).toBeTruthy();
    expect(screen.getByText("Corporation council · elected by the councillors, 2025")).toBeTruthy();
    expect(screen.getByText("Heads the Kochi Corporation council and chairs its meetings")).toBeTruthy();
  });

  it("gives a president no Profile and a card with only its title, as Figma 15c does", () => {
    overview.data = { ...headFixture, level: "president" };
    render(<LocalOfficeView lang="ml" slug="x" elections={[]} declaration={null} />);
    expect(screen.getByRole("heading", { name: "പ്രസിഡന്റ്, Kalamassery Municipality" })).toBeTruthy();
    expect(screen.queryByText("ഈ പദവിയുടെ ചുമതലകൾ")).toBeNull();
    expect(screen.queryByRole("heading", { name: "പ്രൊഫൈൽ" })).toBeNull();
    expect(screen.getByRole("link", { name: "വാർഡ് 40" }).getAttribute("href")).toBe("/ml/ward/kalamassery-municipality-2025-ward-40");
    cleanup();
    // A head whose ward is not on record gets no ward crumb.
    overview.data = { ...headFixture, level: "president", ward: null, wardSlug: null };
    render(<LocalOfficeView lang="en" slug="x" elections={[]} declaration={null} />);
    expect(screen.queryByRole("link", { name: /^Ward / })).toBeNull();
  });

  it("shows a ward councillor's ward in the crumbs and their duties by kind of local body", () => {
    overview.data = councillorFixture;
    render(<LocalOfficeView lang="en" slug="x" elections={[]} declaration={null} />);
    expect(screen.getByRole("link", { name: "Ward 12" }).getAttribute("href")).toBe("/ward/kalamassery-municipality-2025-ward-12");
    expect(screen.getByRole("heading", { name: "Councillor, Ward 12" })).toBeTruthy();
    expect(screen.getByText("Kalamassery Municipality · local body election 2025")).toBeTruthy();
    expect(screen.getByText("Represents Ward 12 in the municipal council")).toBeTruthy();
    cleanup();
    overview.data = { ...councillorFixture, level: "member", localBodyType: "gp" };
    render(<LocalOfficeView lang="en" slug="x" elections={[]} declaration={null} />);
    expect(screen.getByRole("heading", { name: "Member, Ward 12" })).toBeTruthy();
    expect(screen.getByText("Represents Ward 12 in the grama panchayat")).toBeTruthy();
  });

  it("lists the elections below the office card, and no section without any (#131)", () => {
    overview.data = councillorFixture;
    const election = { id: "c", year: 2021, name: { en: "Kerala Assembly 2021", ml: "" }, seat: { en: "Kalamassery", ml: "" }, party: null, partyAwaiting: false, won: false, marginVotes: null, polled: null, votes: null, href: "/results/c" };
    render(<LocalOfficeView lang="en" slug="x" elections={[election]} declaration={null} />);
    const position = within(screen.getByRole("complementary", { name: "Political position" }));
    expect(position.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Political position", "Councillor, Ward 12", "Elections"]);
    cleanup();
    render(<LocalOfficeView lang="en" slug="x" elections={[]} declaration={null} />);
    expect(screen.queryByRole("heading", { name: "Elections" })).toBeNull();
  });
});

