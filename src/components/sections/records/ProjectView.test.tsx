// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LiveProject } from "@/lib/api";
import { ProjectView } from "./ProjectView";

vi.mock("next/navigation", () => ({ useRouter: () => ({ back: () => {}, push: () => {} }) }));
// The footnote reads the signed-in reader; it is not under test here.
vi.mock("@/components/sections/places/PlaceFootnote", () => ({ PlaceFootnote: () => null }));

afterEach(cleanup);

const doc = (id: string, en: string) => ({
  id,
  kind: { en: "Portal report", ml: "Portal report" },
  title: { en, ml: en },
  issuer: { en: "MoSPI", ml: "MoSPI" },
});

// Shaped like GET /works/pap-work:kl/mplads/ws-mp353-2024-2025-145306: the title cites "Works Recommended",
// and the work cites four documents in all.
const project: LiveProject = {
  title: { en: "2 lap tops for Panchayathu U.P School", ml: "2 lap tops for Panchayathu U.P School" },
  titleSource: "67b0865c5f58",
  sanctionedSource: "9a01a6a3f8cd",
  status: "going",
  statusLabel: { en: "In progress", ml: "In progress" },
  fund: { en: "MPLADS", ml: "MPLADS" },
  sanctionedPaise: 7041400,
  releasedPaise: null,
  sources: [
    doc("63de0221cd6e", "Expenditure on Completed and On-going Works"),
    doc("67b0865c5f58", "Works Recommended"),
    doc("9a01a6a3f8cd", "Works Sanctioned"),
    doc("efd6aaaf43ba", "Works Completed"),
  ],
};

const sourceHrefs = () =>
  screen
    .getAllByRole("link")
    .map((a) => a.getAttribute("href"))
    .filter((href) => href?.includes("/source/"));

describe("ProjectView sources (#63)", () => {
  it("links every document the work cites, not only the first", () => {
    render(<ProjectView lang="en" project={project} />);
    for (const title of ["Expenditure on Completed and On-going Works", "Works Recommended", "Works Sanctioned", "Works Completed"]) {
      expect(screen.getByText(title)).toBeTruthy();
    }
    expect(new Set(sourceHrefs())).toEqual(
      new Set(["/source/63de0221cd6e", "/source/67b0865c5f58", "/source/9a01a6a3f8cd", "/source/efd6aaaf43ba"]),
    );
  });

  it("links the title to its own document", () => {
    render(<ProjectView lang="en" project={project} />);
    const link = screen.getByRole("link", { name: "Source of the title" });
    expect(link.getAttribute("href")).toBe("/source/67b0865c5f58");
    expect(link.textContent).toBe("Source");
  });

  it("links the sanctioned amount to its own document, and an amount without one to nothing", () => {
    render(<ProjectView lang="en" project={{ ...project, releasedPaise: 100 }} />);
    expect(screen.getByRole("link", { name: "Source of the sanctioned amount" }).getAttribute("href")).toBe("/source/9a01a6a3f8cd");
    expect(screen.queryByRole("link", { name: "Source of the released amount" })).toBeNull();
  });

  it("keeps Malayalam readers on /ml source pages", () => {
    render(<ProjectView lang="ml" project={project} />);
    expect(sourceHrefs()?.every((href) => href?.startsWith("/ml/source/"))).toBe(true);
    expect(screen.getByRole("link", { name: "തലക്കെട്ടിന്റെ ഉറവിടം" }).getAttribute("href")).toBe("/ml/source/67b0865c5f58");
    expect(screen.getByRole("link", { name: "അനുവദിച്ച തുകയുടെ ഉറവിടം" }).getAttribute("href")).toBe("/ml/source/9a01a6a3f8cd");
  });

  it("shows no title link when the title has no source", () => {
    render(<ProjectView lang="en" project={{ ...project, titleSource: undefined }} />);
    expect(screen.queryByRole("link", { name: "Source of the title" })).toBeNull();
  });
});
