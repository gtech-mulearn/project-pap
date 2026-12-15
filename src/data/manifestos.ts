import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { getPlace, placeCopy } from "@/data/places";
import type { BadgeStatus } from "@/components/ui/StatusBadge";
import type { SplitStatus } from "@/components/ui/StatusSplit";

/**
 * D · Manifestos (Figma section 194:15100):
 * - 14 Manifesto (194:14575 / 194:14836 / 194:14715 / 194:14976): /candidate/mla/manifesto
 * - 15 Promise (194:11687 / 194:11902 / 194:11808 / 194:12015): /candidate/mla/manifesto/piped-drinking-water
 * Mock data copied from the Figma frames; names in [brackets] are Figma placeholders.
 * Only the MLA's 2026 manifesto and the "Piped drinking water" promise are drawn in Figma.
 */

const statusLabels: Record<SplitStatus, Localized> = {
  done: { en: "Completed", ml: "പൂർത്തിയായി" },
  progress: { en: "In progress", ml: "നടക്കുന്നു" },
  idle: { en: "Not started", ml: "തുടങ്ങിയിട്ടില്ല" },
  stalled: { en: "Stalled", ml: "നിലച്ചു" },
};

/** Copy shared by 14 and 15. */
export const manifestoCopy = {
  statusLabels,
  /** Phone header titles. */
  phoneTitle: {
    manifesto: { en: "Manifesto", ml: "പ്രകടനപത്രിക" },
    promise: { en: "Promise", ml: "വാഗ്ദാനം" },
  },
  /** Breadcrumb label of 14 (and its link on 15). */
  crumb: { en: "Manifesto", ml: "പ്രകടനപത്രിക" },
  awaitingVerification: placeCopy.awaitingVerification,
  viewRecord: { en: "View", ml: "കാണുക" },
} satisfies Record<string, unknown>;

type PromiseSummary = {
  slug: string;
  topic: Localized;
  status: BadgeStatus;
  title: Localized;
  evidence: Localized;
  /** Shows the Verify mark beside the row (Figma "Promise with verify mark"). */
  awaitingVerification?: boolean;
};

type SourceRecord = { id: string; kind: Localized; title: Localized; issuer: Localized; recordId: string };

export type PromiseDetail = {
  slug: string;
  /** Breadcrumb label (shorter than the title). */
  crumb: Localized;
  topic: Localized;
  title: Localized;
  source: Localized;
  status: BadgeStatus;
  recordsTitle: Localized;
  records: SourceRecord[];
  /** Caption under the record cards. */
  recordsNote: Localized;
  projectTitle: Localized;
  project: { href: string; photo: string; status: BadgeStatus; title: Localized; caption: Localized };
};

/** One manifesto year: a tab on 14 and the summary and promises shown under it. */
export type ManifestoYear = {
  year: number;
  /** Tab label, e.g. "2026 · current". */
  label: Localized;
  /** Selected when the page opens. */
  current?: boolean;
  /**
   * True when the year's content is sample/demo data rather than taken from Figma. The summary note then says so
   * on the page.
   */
  sample?: boolean;
  summary: { title: Localized; counts: { status: SplitStatus; count: number }[]; note: Localized };
  /** Plain text beside the "Promises" Head ("All 40 ›" — no target in Figma). */
  promisesAll: Localized;
  promises: PromiseSummary[];
};

export type Manifesto = {
  /** Person slug (the MLA). */
  person: string;
  /** Breadcrumb items between the district and the manifesto: the constituency (go:04) and the MLA (go:08). */
  parents: { name: Localized; href: string }[];
  eyebrow: Localized;
  title: Localized;
  intro: Localized;
  tabsLabel: Localized;
  promisesTitle: Localized;
  /** Tabs in Figma order (2026, then 2021). */
  years: ManifestoYear[];
  details: Record<string, PromiseDetail>;
};

const kalamassery = getPlace("kalamassery");
if (kalamassery?.kind !== "assembly") throw new Error("places.ts: Kalamassery assembly constituency is missing");
const constituency = kalamassery.place;

/** The chain is 04's, with the MLA as "You are here"; "6 local bodies" (go:04) opens 04 at its Local bodies block. */
export const manifestoChain = constituency.chain.map((c) =>
  c.href?.startsWith("#") ? { ...c, href: `${routes.place(constituency.slug)}${c.href}` } : c,
);

const mla = "mla"; // the MLA's candidate slug: /candidate/mla (same person as 08 MLA)

const pipedDrinkingWater: PromiseDetail = {
  slug: "piped-drinking-water",
  crumb: { en: "Piped drinking water", ml: "പൈപ്പ് വഴി കുടിവെള്ളം" },
  topic: { en: "Water", ml: "കുടിവെള്ളം" },
  title: { en: "Piped drinking water to every household", ml: "എല്ലാ വീടുകളിലും പൈപ്പ് വഴി കുടിവെള്ളം" },
  source: { en: "Manifesto 2026 · page 14", ml: "പ്രകടനപത്രിക 2026 · പേജ് 14" },
  status: "progress",
  recordsTitle: { en: "What the records say", ml: "രേഖകൾ പറയുന്നത്" },
  records: [
    {
      id: "kwa-alv-pr-2026-06", // go:20
      kind: { en: "Progress report", ml: "പുരോഗതി റിപ്പോർട്ട്" },
      title: {
        en: "Kalamassery piped water supply, quarter ending Jun 2026",
        ml: "കളമശ്ശേരി പൈപ്പ് ജലവിതരണം, ജൂൺ 2026 പാദം",
      },
      issuer: { en: "Kerala Water Authority", ml: "കേരള വാട്ടർ അതോറിറ്റി" },
      recordId: "KWA/ALV/PR/2026/06",
    },
    {
      id: "kwa-alv-wo-2026-88", // go:20
      kind: { en: "Work order", ml: "പ്രവൃത്തി ഉത്തരവ്" },
      title: { en: "Drinking water pipeline, phase 1", ml: "കുടിവെള്ള പൈപ്പ്‌ലൈൻ, ഒന്നാം ഘട്ടം" },
      issuer: { en: "Kerala Water Authority", ml: "കേരള വാട്ടർ അതോറിറ്റി" },
      recordId: "KWA/ALV/WO/2026/88",
    },
  ],
  recordsNote: {
    en: "In progress: work has started under an official order. It becomes Completed when a completion certificate is filed.",
    ml: "നടക്കുന്നു: ഔദ്യോഗിക ഉത്തരവ് പ്രകാരം പണി തുടങ്ങി. പൂർത്തീകരണ സർട്ടിഫിക്കറ്റ് ലഭിക്കുമ്പോൾ പൂർത്തിയായി എന്നാകും.",
  },
  projectTitle: { en: "The project behind it", ml: "ഇതിനു പിന്നിലെ പദ്ധതി" },
  project: {
    href: routes.project("drinking-water-pipeline-phase-1"), // go:17 (same slug as the 02 search result)
    // Figma export; Figma gives no photographer, source or licence for this photo (see PROJECT_PROGRESS.md).
    photo: "/assets/images/drinking-water-pipeline.jpg",
    status: "progress",
    title: { en: "Drinking water pipeline, phase 1", ml: "കുടിവെള്ള പൈപ്പ്‌ലൈൻ, ഒന്നാം ഘട്ടം" },
    caption: { en: "MLA fund · ₹3.5 Cr", ml: "എം.എൽ.എ ഫണ്ട് · ₹3.5 കോടി" },
  },
};

/** 2026 · current — content from the Figma frames. */
const year2026: ManifestoYear = {
  year: 2026,
  label: { en: "2026 · current", ml: "2026 · നിലവിലുള്ളത്" },
  current: true,
  summary: {
    title: { en: "40 promises, 12 completed", ml: "40 വാഗ്ദാനങ്ങൾ, 12 പൂർത്തിയായി" },
    counts: [
      { status: "done", count: 12 },
      { status: "progress", count: 15 },
      { status: "idle", count: 10 },
      { status: "stalled", count: 3 },
    ],
    note: {
      en: "A status changes only when an official document is attached.",
      ml: "ഔദ്യോഗിക രേഖ ചേർക്കുമ്പോൾ മാത്രമേ നില മാറൂ.",
    },
  },
  promisesAll: { en: "All 40 ›", ml: "എല്ലാം 40 ›" },
  promises: [
    {
      slug: pipedDrinkingWater.slug, // go:15 → 15 Promise
      topic: pipedDrinkingWater.topic,
      status: "progress",
      title: pipedDrinkingWater.title,
      evidence: {
        en: "Evidence: Kerala Water Authority progress report, Jun 2026",
        ml: "തെളിവ്: കേരള വാട്ടർ അതോറിറ്റി പുരോഗതി റിപ്പോർട്ട്, ജൂൺ 2026",
      },
    },
    {
      slug: "resurface-damaged-roads", // go:15 — no detail in Figma (404)
      topic: { en: "Roads", ml: "റോഡുകൾ" },
      status: "done",
      title: { en: "Resurface damaged roads", ml: "തകർന്ന റോഡുകൾ പുനർനിർമ്മിക്കും" },
      evidence: {
        en: "Evidence: PWD completion certificate, Aug 2026",
        ml: "തെളിവ്: പൊതുമരാമത്ത് പൂർത്തീകരണ സർട്ടിഫിക്കറ്റ്, ഓഗ 2026",
      },
    },
    {
      slug: "24-hour-primary-health-centre", // go:15 — no detail in Figma (404)
      topic: { en: "Health", ml: "ആരോഗ്യം" },
      status: "done",
      title: { en: "A 24-hour primary health centre", ml: "24 മണിക്കൂർ പ്രാഥമികാരോഗ്യ കേന്ദ്രം" },
      evidence: { en: "Evidence: Health department order, Sep 2026", ml: "തെളിവ്: ആരോഗ്യ വകുപ്പ് ഉത്തരവ്, സെപ്റ്റ 2026" },
      awaitingVerification: true,
    },
    {
      slug: "clean-up-periyar-at-eloor", // go:15 — no detail in Figma (404)
      topic: { en: "Environment", ml: "പരിസ്ഥിതി" },
      status: "idle",
      title: { en: "Clean up the Periyar stretch at Eloor", ml: "ഏലൂരിലെ പെരിയാർ ഭാഗം ശുചീകരിക്കും" },
      evidence: { en: "No official record yet", ml: "ഔദ്യോഗിക രേഖ ഇനിയും ഇല്ല" },
    },
  ],
};

/**
 * 2021 · past — SAMPLE / DEMO DATA. Figma draws only the "2021 · past" tab, with no content, and no 2021 manifesto
 * is available for this placeholder MLA. Everything below is invented for demonstration and must be replaced by
 * the real 2021 manifesto before launch. The page says so in the summary note, and no row cites an official
 * record or carries a Verify mark.
 */
const sampleEvidence: Localized = { en: "Sample data · no official record", ml: "മാതൃകാ ഡാറ്റ · ഔദ്യോഗിക രേഖയില്ല" };
const year2021: ManifestoYear = {
  year: 2021,
  label: { en: "2021 · past", ml: "2021 · മുൻ" },
  sample: true,
  summary: {
    title: { en: "35 promises, 22 completed", ml: "35 വാഗ്ദാനങ്ങൾ, 22 പൂർത്തിയായി" },
    counts: [
      { status: "done", count: 22 },
      { status: "progress", count: 4 },
      { status: "idle", count: 3 },
      { status: "stalled", count: 6 },
    ],
    note: {
      en: "Sample data for demonstration only: not taken from an official 2021 manifesto.",
      ml: "പ്രദർശനത്തിനുള്ള മാതൃകാ ഡാറ്റ മാത്രം: ഔദ്യോഗിക 2021 പ്രകടനപത്രികയിൽ നിന്നുള്ളതല്ല.",
    },
  },
  promisesAll: { en: "All 35 ›", ml: "എല്ലാം 35 ›" },
  // Links follow the same /candidate/[slug]/manifesto/[promise] route as 2026's rows; no detail exists (404).
  promises: [
    {
      slug: "2021-smart-classrooms-in-government-schools",
      topic: { en: "Education", ml: "വിദ്യാഭ്യാസം" },
      status: "done",
      title: { en: "Smart classrooms in every government school", ml: "എല്ലാ സർക്കാർ സ്കൂളുകളിലും സ്മാർട്ട് ക്ലാസ്മുറികൾ" },
      evidence: sampleEvidence,
    },
    {
      slug: "2021-dialysis-unit-at-taluk-hospital",
      topic: { en: "Health", ml: "ആരോഗ്യം" },
      status: "progress",
      title: { en: "A dialysis unit at the taluk hospital", ml: "താലൂക്ക് ആശുപത്രിയിൽ ഡയാലിസിസ് യൂണിറ്റ്" },
      evidence: sampleEvidence,
    },
    {
      slug: "2021-footpaths-on-main-town-roads",
      topic: { en: "Roads", ml: "റോഡുകൾ" },
      status: "done",
      title: { en: "Footpaths on the main town roads", ml: "പ്രധാന നഗര റോഡുകളിൽ നടപ്പാതകൾ" },
      evidence: sampleEvidence,
    },
    {
      slug: "2021-waste-collection-in-every-ward",
      topic: { en: "Waste", ml: "മാലിന്യം" },
      status: "idle",
      title: { en: "Door-to-door waste collection in every ward", ml: "എല്ലാ വാർഡുകളിലും വീടുതോറുമുള്ള മാലിന്യ ശേഖരണം" },
      evidence: sampleEvidence,
    },
  ],
};

const mlaManifesto: Manifesto = {
  person: mla,
  parents: [
    { name: constituency.name, href: routes.place(constituency.slug) }, // go:04
    { name: { en: "[MLA name]", ml: "[എം.എൽ.എയുടെ പേര്]" }, href: routes.person(mla) }, // go:08
  ],
  eyebrow: { en: "Manifesto", ml: "പ്രകടനപത്രിക" },
  title: { en: "Manifesto promises for Kalamassery", ml: "കളമശ്ശേരിക്കുള്ള പ്രകടനപത്രിക വാഗ്ദാനങ്ങൾ" },
  intro: {
    en: "From the manifesto of the front the MLA contested with.",
    ml: "എം.എൽ.എ മത്സരിച്ച മുന്നണിയുടെ പ്രകടനപത്രികയിൽ നിന്ന്.",
  },
  tabsLabel: { en: "Manifesto year", ml: "പ്രകടനപത്രിക വർഷം" },
  promisesTitle: { en: "Promises", ml: "വാഗ്ദാനങ്ങൾ" },
  years: [year2026, year2021],
  details: { [pipedDrinkingWater.slug]: pipedDrinkingWater },
};

const manifestos: Record<string, Manifesto> = { [mlaManifesto.person]: mlaManifesto };

export function getManifesto(person: string): Manifesto | undefined {
  return Object.hasOwn(manifestos, person) ? manifestos[person] : undefined;
}

export function getPromise(person: string, slug: string): { manifesto: Manifesto; promise: PromiseDetail } | undefined {
  const manifesto = getManifesto(person);
  if (!manifesto || !Object.hasOwn(manifesto.details, slug)) return undefined;
  return { manifesto, promise: manifesto.details[slug] };
}

/** Source records each promise page (15) cites — read by 20 Source record to count "Used on". */
export function promiseRecordCitations(): { page: string; id: string }[] {
  return Object.values(manifestos).flatMap((m) =>
    Object.values(m.details).flatMap((p) => p.records.map((r) => ({ page: routes.promise(m.person, p.slug), id: r.id }))),
  );
}
