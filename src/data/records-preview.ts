import type { LiveManifesto, LiveProject, LivePromise, LiveSourceRecord, RecordStatus } from "@/lib/api";
import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import type { SplitStatus } from "@/components/ui/StatusSplit";
import { getManifesto, getPromise, manifestoChain, manifestoCopy } from "./manifestos";
import { getProject, getProjectsIn, projectChain, projectParents } from "./projects";

/**
 * DEV PREVIEW ONLY: the V6 manifesto (17), promise (18, 18a) and project (19, 19a) pages filled with the Figma sample data, while
 * the API has no promises or works. Every function returns null outside `npm run dev`, so production never shows
 * these figures, and an API record that is missing is never replaced by them. The pages label them "Preview data".
 * Content: data/manifestos.ts and data/projects.ts (copied from Figma before), plus the 18a page line and the 19a
 * detail, copied from those Figma frames (595:104642, 595:107893).
 * URLs (the middleware sends them to the V6 pages in development):
 *   /candidate/mla/manifesto (?year=2021), /candidate/mla/manifesto/piped-drinking-water, /candidate/mla/manifesto/clean-up-periyar-at-eloor,
 *   /projects/drinking-water-pipeline-phase-1, /projects/four-lane-hmt-edappally-road
 */
const DEV = process.env.NODE_ENV === "development";

const statusOf: Record<SplitStatus, RecordStatus> = { done: "done", progress: "going", idle: "idle", stalled: "stalled" };
const label = (s: SplitStatus) => manifestoCopy.statusLabels[s];
const page14: Localized = { en: "Manifesto 2026 · page 14", ml: "പ്രകടനപത്രിക 2026 · പേജ് 14" };
const crore = (n: number) => Math.round(n * 1e9); // ₹ n Cr in paise

function samplePerson() {
  const manifesto = getManifesto("mla")!;
  const [constituency, mla] = manifesto.parents;
  return { id: manifesto.person, slug: manifesto.person, name: mla.name, parents: [constituency], chain: manifestoChain };
}

export function previewManifesto(person: string, year: string | undefined): LiveManifesto | null {
  const manifesto = DEV ? getManifesto(person) : undefined;
  if (!manifesto) return null;
  const current = manifesto.years.find((y) => String(y.year) === year) ?? manifesto.years.find((y) => y.current)!;
  const counts = current.summary.counts;
  return {
    preview: true,
    person: samplePerson(),
    place: manifesto.parents[0].name,
    summary: manifesto.intro,
    years: manifesto.years.map((y) => ({ label: y.label, href: `${routes.manifesto(person)}?year=${y.year}`, current: y === current })),
    note: current.summary.note,
    all: current.promisesAll,
    total: counts.reduce((n, c) => n + c.count, 0),
    counts: counts.map((c) => ({ status: statusOf[c.status], label: label(c.status), count: c.count })),
    rows: current.promises.map((p) => ({
      id: p.slug,
      title: p.title,
      topic: p.topic,
      status: statusOf[p.status],
      statusLabel: label(p.status),
      evidence: p.evidence,
    })),
  };
}

export function previewPromise(person: string, slug: string): LivePromise | null {
  if (!DEV || person !== "mla") return null;
  const detail = getPromise(person, slug)?.promise;
  if (detail) {
    return {
      preview: true,
      person: samplePerson(),
      promise: { id: slug, title: detail.title, topic: detail.topic, status: statusOf[detail.status], statusLabel: label(detail.status) },
      source: detail.source,
      sources: detail.records.map((r): LiveSourceRecord => ({ ...r, citedBy: 0 })),
      project: {
        href: detail.project.href,
        title: detail.project.title,
        caption: detail.project.caption,
        status: statusOf[detail.project.status],
        statusLabel: label(detail.project.status),
      },
    };
  }
  // 18a: a promise with no official record (its row is on 17; Figma draws its page with the same page line).
  const row = getManifesto(person)?.years.flatMap((y) => y.promises).find((p) => p.slug === slug);
  if (slug !== "clean-up-periyar-at-eloor" || !row) return null;
  return {
    preview: true,
    person: samplePerson(),
    promise: { id: slug, title: row.title, topic: row.topic, status: statusOf[row.status], statusLabel: label(row.status) },
    source: page14,
    sources: [],
  };
}

const kalamassery = projectParents[0];
const place = { name: kalamassery.name, href: kalamassery.href, projectsHref: routes.projectsIn("kalamassery"), chain: projectChain };

export function previewProject(slug: string): LiveProject | null {
  if (!DEV) return null;
  const detail = getProject(slug);
  if (detail) {
    const fact = (en: string) => detail.facts.find((f) => f.label.en === en)!.value;
    return {
      preview: true,
      place,
      title: detail.title,
      location: detail.location,
      status: statusOf[detail.status],
      statusLabel: label(detail.status),
      fund: fact("Fund"),
      steps: { recommended: fact("Recommended by"), approved: fact("Approved by"), carried: fact("Carried out by") },
      sanctionedPaise: crore(3.5),
      releasedPaise: crore(2.2),
      sanctionedAwaiting: true,
      releasedAwaiting: true,
      sources: [{ ...detail.record, citedBy: 0 }],
    };
  }
  // 19a: its row is on 16; the detail below is Figma's 19a frame.
  const row = getProjectsIn("kalamassery")?.projects.find((p) => p.slug === slug);
  if (slug !== "four-lane-hmt-edappally-road" || !row) return null;
  const stateBudget: Localized = { en: "State budget", ml: "സംസ്ഥാന ബജറ്റ്" };
  return {
    preview: true,
    place,
    title: row.title,
    location: kalamassery.name,
    status: "stalled",
    statusLabel: label("stalled"),
    fund: stateBudget,
    steps: {
      recommended: { en: "Not set by a representative", ml: "ജനപ്രതിനിധി ശുപാർശ ചെയ്തതല്ല" },
      approved: stateBudget,
      carried: { en: "PWD", ml: "പൊതുമരാമത്ത് വകുപ്പ്" },
    },
    sanctionedPaise: crore(12),
    releasedPaise: null,
    sanctionedAwaiting: true,
    sources: [],
  };
}
