import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { getPlace } from "@/data/places";
import { manifestoCopy } from "@/data/manifestos";
import type { BadgeStatus, DotBadgeStatus } from "@/components/ui/StatusBadge";

/**
 * E · Projects (Figma section 194:15101):
 * - 16 Projects (194:12109 / 194:12358 / 194:12238 / 194:12485): /projects?place=kalamassery
 * - 17 Project (194:12605 / 194:12818 / 194:12721 / 194:12934): /projects/drinking-water-pipeline-phase-1
 * Mock data copied from the Figma frames; names in [brackets] are Figma placeholders.
 * Only Kalamassery's list and the drinking water pipeline are drawn in Figma.
 */

/** Copy shared by 16 and 17 (status labels are the D · Manifestos ones, identical in Figma). */
export const projectCopy = {
  statusLabels: manifestoCopy.statusLabels,
  /** Phone header titles. */
  phoneTitle: {
    projects: { en: "Projects", ml: "പദ്ധതികൾ" },
    project: { en: "Project", ml: "പദ്ധതി" },
  },
  /** Breadcrumb label of 16 (and its link on 17). */
  crumb: { en: "Projects", ml: "പദ്ധതികൾ" },
  tabsLabel: { en: "Fund", ml: "ഫണ്ട്" },
} satisfies Record<string, unknown>;

/** Where the money comes from (the 16 tabs filter on it). */
export type FundSource = "mla" | "mp" | "state" | "csr";

export type ProjectSummary = {
  slug: string;
  source: FundSource;
  status: DotBadgeStatus;
  title: Localized;
  /** "Fund · amount · who" line. */
  caption: Localized;
};

export type ProjectPlace = {
  /** Place slug used in /projects?place=… */
  place: string;
  eyebrow: Localized;
  title: Localized;
  intro: Localized;
  tabs: { label: Localized; source?: FundSource }[];
  projects: ProjectSummary[];
};

export type ProjectDetail = {
  slug: string;
  /** Place the project belongs to (its 16 list). */
  place: string;
  /** Breadcrumb label (shorter than the title). */
  crumb: Localized;
  eyebrow: Localized;
  title: Localized;
  location: Localized;
  status: BadgeStatus;
  factsTitle: Localized;
  facts: { label: Localized; value: Localized }[];
  moneyTitle: Localized;
  money: { label: Localized; value: Localized }[];
  sourceTitle: Localized;
  record: { id: string; kind: Localized; title: Localized; issuer: Localized; recordId: string };
};

const kalamassery = getPlace("kalamassery");
if (kalamassery?.kind !== "assembly") throw new Error("places.ts: Kalamassery assembly constituency is missing");
const constituency = kalamassery.place;

/** The chain is 04's (MLA "You are here"); "6 local bodies" (go:04) opens 04 at its Local bodies block. */
export const projectChain = constituency.chain.map((c) =>
  c.href?.startsWith("#") ? { ...c, href: `${routes.place(constituency.slug)}${c.href}` } : c,
);

const drinkingWater = "drinking-water-pipeline-phase-1"; // same slug as the 02 search result and 15's project card

const kalamasseryProjects: ProjectPlace = {
  place: constituency.slug,
  eyebrow: { en: "Projects", ml: "പദ്ധതികൾ" },
  title: { en: "Projects in Kalamassery", ml: "കളമശ്ശേരിയിലെ പദ്ധതികൾ" },
  intro: {
    en: "29 projects, grouped by where the money comes from.",
    ml: "29 പദ്ധതികൾ, പണം വരുന്ന വഴി അനുസരിച്ച്.",
  },
  tabs: [
    { label: { en: "All 29", ml: "എല്ലാം 29" } },
    { label: { en: "MLA fund 12", ml: "എം.എൽ.എ ഫണ്ട് 12" }, source: "mla" },
    { label: { en: "MP fund 7", ml: "എം.പി ഫണ്ട് 7" }, source: "mp" },
  ],
  projects: [
    {
      slug: drinkingWater, // go:17 → 17 Project
      source: "mla",
      status: "progress",
      title: { en: "Drinking water pipeline, phase 1", ml: "കുടിവെള്ള പൈപ്പ്‌ലൈൻ, ഒന്നാം ഘട്ടം" },
      caption: {
        en: "MLA fund · ₹3.5 Cr · recommended by [MLA name]",
        ml: "എം.എൽ.എ ഫണ്ട് · ₹3.5 കോടി · ശുപാർശ: [എം.എൽ.എയുടെ പേര്]",
      },
    },
    {
      slug: "bus-shelters-kalamassery-eloor", // go:17 — no detail in Figma (404)
      source: "mp",
      status: "done",
      title: { en: "Bus shelters, Kalamassery and Eloor", ml: "ബസ് കാത്തിരിപ്പ് കേന്ദ്രങ്ങൾ, കളമശ്ശേരി, ഏലൂർ" },
      caption: {
        en: "MP fund · ₹48 L · recommended by [MP name]",
        ml: "എം.പി ഫണ്ട് · ₹48 ലക്ഷം · ശുപാർശ: [എം.പിയുടെ പേര്]",
      },
    },
    {
      slug: "four-lane-hmt-edappally-road", // go:17 — no detail in Figma (404)
      source: "state",
      status: "stalled",
      title: { en: "Four-lane HMT to Edappally road", ml: "എച്ച്.എം.ടി–ഇടപ്പള്ളി നാലുവരി പാത" },
      caption: {
        en: "State budget · ₹12 Cr · carried out by PWD",
        ml: "സംസ്ഥാന ബജറ്റ് · ₹12 കോടി · നിർവഹണം: പൊതുമരാമത്ത് വകുപ്പ്",
      },
    },
    {
      slug: "smart-classrooms-ghss-kalamassery", // go:17 — no detail in Figma (404)
      source: "csr",
      status: "done",
      title: { en: "Smart classrooms, GHSS Kalamassery", ml: "സ്മാർട്ട് ക്ലാസ്മുറികൾ, ജി.എച്ച്.എസ്.എസ് കളമശ്ശേരി" },
      caption: { en: "CSR · ₹35 L · [Company name]", ml: "സി.എസ്.ആർ · ₹35 ലക്ഷം · [കമ്പനിയുടെ പേര്]" },
    },
  ],
};

const drinkingWaterPipeline: ProjectDetail = {
  slug: drinkingWater,
  place: constituency.slug,
  crumb: { en: "Drinking water pipeline", ml: "കുടിവെള്ള പൈപ്പ്‌ലൈൻ" },
  eyebrow: { en: "Project", ml: "പദ്ധതി" },
  title: { en: "Drinking water pipeline, phase 1", ml: "കുടിവെള്ള പൈപ്പ്‌ലൈൻ, ഒന്നാം ഘട്ടം" },
  location: { en: "Wards 4 to 15, Kalamassery Municipality", ml: "വാർഡ് 4 മുതൽ 15 വരെ, കളമശ്ശേരി നഗരസഭ" },
  status: "progress",
  factsTitle: { en: "Who pays and who approved", ml: "പണം ആരുടേത്, അനുമതി ആര് നൽകി" },
  facts: [
    { label: { en: "Fund", ml: "ഫണ്ട്" }, value: { en: "MLA asset development fund", ml: "എം.എൽ.എ ആസ്തി വികസന ഫണ്ട്" } },
    { label: { en: "Recommended by", ml: "ശുപാർശ ചെയ്തത്" }, value: { en: "[MLA name]", ml: "[എം.എൽ.എയുടെ പേര്]" } },
    { label: { en: "Approved by", ml: "അനുമതി" }, value: { en: "Finance Department, Mar 2026", ml: "ധനകാര്യ വകുപ്പ്, മാർ 2026" } },
    { label: { en: "Carried out by", ml: "നടപ്പാക്കുന്നത്" }, value: { en: "Kerala Water Authority", ml: "കേരള വാട്ടർ അതോറിറ്റി" } },
  ],
  moneyTitle: { en: "Money", ml: "പണം" },
  money: [
    { label: { en: "Sanctioned", ml: "അനുവദിച്ചത്" }, value: { en: "₹3.5 Cr", ml: "₹3.5 കോടി" } },
    { label: { en: "Released", ml: "വിട്ടുനൽകിയത്" }, value: { en: "₹2.2 Cr", ml: "₹2.2 കോടി" } },
  ],
  sourceTitle: { en: "Source", ml: "ഉറവിടം" },
  record: {
    id: "kwa-alv-wo-2026-88", // go:20 — the same work order as 15's second record
    kind: { en: "Work order", ml: "പ്രവൃത്തി ഉത്തരവ്" },
    title: { en: "Drinking water pipeline, phase 1", ml: "കുടിവെള്ള പൈപ്പ്‌ലൈൻ, ഒന്നാം ഘട്ടം" },
    issuer: { en: "Kerala Water Authority", ml: "കേരള വാട്ടർ അതോറിറ്റി" },
    recordId: "KWA/ALV/WO/2026/88",
  },
};

const placeLists: Record<string, ProjectPlace> = { [kalamasseryProjects.place]: kalamasseryProjects };
const details: Record<string, ProjectDetail> = { [drinkingWaterPipeline.slug]: drinkingWaterPipeline };

export function getProjectsIn(place: string | undefined): ProjectPlace | undefined {
  return place && Object.hasOwn(placeLists, place) ? placeLists[place] : undefined;
}

export function getProject(slug: string): ProjectDetail | undefined {
  return Object.hasOwn(details, slug) ? details[slug] : undefined;
}

/** Source record each project page (17) cites — read by 20 Source record to count "Used on". */
export function projectRecordCitations(): { page: string; id: string }[] {
  return Object.values(details).map((d) => ({ page: routes.project(d.slug), id: d.record.id }));
}

/** Breadcrumb items after "Kerala › Ernakulam": the constituency (go:04). */
export const projectParents = [{ name: constituency.name, href: routes.place(constituency.slug) }];
