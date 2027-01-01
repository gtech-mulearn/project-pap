// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LiveProject } from "@/lib/api";
import { formatPaise } from "@/lib/api/format";
import { formatDate } from "@/lib/dates";
import { t } from "@/lib/i18n";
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

describe("ProjectView's Projects link (#123)", () => {
  const place = { name: { en: "Paravur", ml: "പറവൂർ" }, href: "/place/paravur", worksHref: "/browse?category=money&place=paravur", chain: [] };

  it("opens the works of its place, in the reader's language", () => {
    const { rerender } = render(<ProjectView lang="en" project={{ ...project, place }} />);
    expect(screen.getByRole("link", { name: "Projects" }).getAttribute("href")).toBe("/browse?category=money&place=paravur");
    rerender(<ProjectView lang="ml" project={{ ...project, place }} />);
    expect(screen.getByRole("link", { name: "പദ്ധതികൾ" }).getAttribute("href")).toBe("/ml/browse?category=money&place=paravur");
  });

  it("opens every work when it names no place", () => {
    render(<ProjectView lang="en" project={project} />);
    expect(screen.getByRole("link", { name: "Projects" }).getAttribute("href")).toBe("/browse?category=money");
  });
});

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

// Shaped like GET /works/pap-work:kl/mplads/ws-mp352-2025-2026-163423: fully paid, completion reported, still in progress.
const reported: LiveProject = {
  ...project,
  title: { en: "Completion work of Govt.Boys HSS, North Paravur", ml: "Completion work of Govt.Boys HSS, North Paravur" },
  sanctionedPaise: 87317900,
  spentPaise: 87317900,
  trail: [
    { type: "administrative_sanction", label: { en: "Administrative sanction", ml: "ഭരണാനുമതി" }, on: "2025-10-31", paise: 87317900, source: "9a01a6a3f8cd", awaiting: false },
    { type: "other_payment", label: { en: "Payment", ml: "പണം നൽകി" }, on: "2025-10-31", paise: 70722000, source: "63de0221cd6e", awaiting: false },
    { type: "other_payment", label: { en: "Payment", ml: "പണം നൽകി" }, on: "2026-03-11", paise: 16595900, source: "63de0221cd6e", awaiting: false },
    { type: "completion_report", label: { en: "Completion reported", ml: "പൂർത്തീകരണം റിപ്പോർട്ട് ചെയ്തു" }, on: "2026-09-16", paise: null, source: "efd6aaaf43ba", awaiting: false },
  ],
};

describe("ProjectView spent and steps (#101)", () => {
  it("shows the spent amount beside the sanctioned one", () => {
    render(<ProjectView lang="en" project={reported} />);
    expect(screen.getByText("Spent")).toBeTruthy();
    expect(screen.getAllByText(formatPaise(87317900, "en")).length).toBeGreaterThanOrEqual(2);
  });

  it("lists every step with its date, amount and source, oldest first", () => {
    render(<ProjectView lang="en" project={reported} />);
    const items = screen.getAllByRole("listitem").filter((li) => /Administrative sanction|Payment|Completion reported/.test(li.textContent ?? ""));
    expect(items.map((li) => li.textContent)).toEqual([
      `Administrative sanction · ${formatPaise(87317900, "en")}31 Oct 2025 · Source`,
      `Payment · ${formatPaise(70722000, "en")}31 Oct 2025 · Source`,
      `Payment · ${formatPaise(16595900, "en")}11 Mar 2026 · Source`,
      `Completion reported${formatDate("2026-09-16", "en")} · Source`,
    ]);
    expect(items.map((li) => within(li).getByRole("link").getAttribute("href"))).toEqual([
      "/source/9a01a6a3f8cd",
      "/source/63de0221cd6e",
      "/source/63de0221cd6e",
      "/source/efd6aaaf43ba",
    ]);
  });

  it("keeps the work in progress and names the completion report beside it", () => {
    render(<ProjectView lang="en" project={reported} />);
    expect(screen.getByText("In progress")).toBeTruthy();
    expect(screen.getByText(`Completion reported on ${formatDate("2026-09-16", "en")}`)).toBeTruthy();
  });

  it("shows no spent card, steps or report line when the API gives none", () => {
    render(<ProjectView lang="en" project={project} />);
    expect(screen.queryByText("Spent")).toBeNull();
    expect(screen.queryByText("Steps")).toBeNull();
    expect(screen.queryByText(/Completion reported/)).toBeNull();
  });
});

describe.each([
  { lang: "en", line: "The portal reports completion. No completion certificate is on record yet." },
  { lang: "ml", line: "പൂർത്തിയായതായി പോർട്ടൽ റിപ്പോർട്ട് ചെയ്യുന്നു. പൂർത്തീകരണ സർട്ടിഫിക്കറ്റ് ഇതുവരെ രേഖയിലില്ല." },
] as const)("ProjectView completion report without a certificate (#255), $lang", ({ lang, line }) => {
  const step = (type: string, on: string | null = "2026-09-16") => ({ type, label: { en: type, ml: type }, on, paise: null, source: null, awaiting: false });
  const report = step("completion_report");
  const show = (over: Partial<LiveProject>) => render(<ProjectView lang={lang} project={{ ...project, ...over }} />);

  it("says so beside the status, and keeps the report's date", () => {
    show({ trail: [step("administrative_sanction"), report] });
    expect(screen.getByText(line).parentElement).toBe(screen.getByText("In progress").parentElement);
    expect(screen.getByText(t(lang, "records.project.completionReported", { date: formatDate("2026-09-16", lang) }))).toBeTruthy();
  });

  it("says so when the report has no date", () => {
    show({ trail: [step("completion_report", null)] });
    expect(screen.getByText(line)).toBeTruthy();
    expect(screen.queryByText((text) => text.includes(t(lang, "records.project.completionReported", { date: "" }).trim()))).toBeNull();
  });

  it.each([
    ["a report and a completion certificate", [report, step("completion_certificate")]],
    ["a report and a utilisation certificate", [step("utilisation_certificate"), report]],
    ["a certificate only", [step("completion_certificate")]],
    ["neither", [step("administrative_sanction")]],
    ["an empty trail", []],
    ["no trail", undefined],
  ])("says nothing with %s", (_, trail) => {
    show({ trail });
    expect(screen.queryByText(line)).toBeNull();
  });

  it("never contradicts a Completed status", () => {
    show({ status: "done", statusLabel: { en: "Completed", ml: "Completed" }, trail: [report] });
    expect(screen.queryByText(line)).toBeNull();
  });
});

describe("ProjectView without a place (#105)", () => {
  const noPlace = { awaiting: false };

  it("says that the official record names no place", () => {
    const { rerender } = render(<ProjectView lang="en" project={{ ...project, noPlace }} />);
    expect(screen.getByText("The official record names no place")).toBeTruthy();
    rerender(<ProjectView lang="ml" project={{ ...project, noPlace }} />);
    expect(screen.getByText("ഔദ്യോഗിക രേഖയിൽ സ്ഥലം പറയുന്നില്ല")).toBeTruthy();
  });

  it("says nothing while nobody has checked the record", () => {
    render(<ProjectView lang="en" project={project} />);
    expect(screen.queryByText("The official record names no place")).toBeNull();
  });
});
