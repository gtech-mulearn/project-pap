import type { Localized } from "@/lib/i18n";
import type { LocalBodyPlace } from "@/data/places";
import { liveCopy } from "@/data/live-copy";
import { awaitsCheck, factValue, localize, localizeFact } from "../format";
import { findPlaceBySlug, getFunds, getLoans, getPromise, getWork, listPersonPromises } from "../services";
import type { Fact, PromiseRecordApi } from "../types";
import type { ChainEntry } from "./common";
import { loadPerson, type LivePerson } from "./person";
import { loadPlace } from "./places";
import { loadSourceRecord, type LiveSourceRecord } from "./source";

/**
 * V6 Records (Figma 16-21) from the PAP API. Every value is the API's; a value it does not have stays null and the
 * page says "Not added yet". The source records shown are the ones the facts themselves cite (Fact.source).
 */

/** The four status colours of Design System V6 · 09 (Completed, In progress, Not started, Stalled). */
export type RecordStatus = "done" | "going" | "idle" | "stalled";

const statusOf: Record<string, RecordStatus> = {
  completed: "done",
  in_progress: "going",
  modified: "going",
  stalled: "stalled",
  dropped: "stalled",
  not_started: "idle",
  no_record: "idle",
};

export function recordStatus(status: string): RecordStatus {
  return statusOf[status] ?? "idle";
}

/** API status → its label; an unknown status shows "No official record yet", never a guess. */
function statusLabel(status: string): Localized {
  return liveCopy.projects.status[status] ?? (status === "not_started" ? liveCopy.records.notStarted : liveCopy.projects.status.no_record);
}

function topicLabel(category: string | null): Localized | null {
  if (!category) return null;
  const text = category.replace(/_/g, " ");
  return { en: text, ml: text };
}

/** The distinct source records cited by these facts, read from GET /records/{hash12} (missing ones dropped). */
async function sourcesOf(facts: (Fact<unknown> | null | undefined)[]): Promise<LiveSourceRecord[]> {
  const hashes = [...new Set(facts.filter((f): f is Fact<unknown> => !!f?.source).map((f) => f.source))];
  const records = await Promise.all(hashes.map((h) => loadSourceRecord(h)));
  return records.filter((r): r is LiveSourceRecord => !!r);
}

// ---- 17 Manifesto

export type ManifestoRow = {
  id: string;
  title: Localized;
  topic: Localized | null;
  status: RecordStatus;
  statusLabel: Localized;
  /** "Evidence: …" under the title: not on the API yet, only in the dev preview. */
  evidence?: Localized;
};

export type LiveManifesto = {
  person: RecordPerson;
  total: number;
  /** Status counts in the bar's order; only statuses with promises. */
  counts: { status: RecordStatus; label: Localized; count: number }[];
  rows: ManifestoRow[];
  /** Below: not on the API yet, only in the dev preview (Figma 17). */
  /** "24 promises for Kochi": the place; else the person's name. */
  place?: Localized;
  /** The line under the title. */
  summary?: Localized;
  /** Year pills (2026 · current, 2021 · past). */
  years?: { label: Localized; href: string; current: boolean }[];
  /** Replaces the note under the bar. */
  note?: Localized;
  /** "All 40 ›" beside "Promises" (no target in Figma). */
  all?: Localized;
  /** Figma sample data (npm run dev only): the page says so. */
  preview?: boolean;
};

function manifestoRow(p: PromiseRecordApi): ManifestoRow {
  return {
    id: p.id,
    title: localizeFact(p.title, liveCopy.notAddedYet),
    topic: topicLabel(p.category),
    status: recordStatus(p.status),
    statusLabel: statusLabel(p.status),
  };
}

const BAR_ORDER: RecordStatus[] = ["done", "going", "idle", "stalled"];

export async function loadManifesto(personId: string): Promise<LiveManifesto | null> {
  const [person, promises] = await Promise.all([loadPerson(personId), listPersonPromises(personId)]);
  if (!person) return null;
  const sums = new Map<RecordStatus, { label: Localized; count: number }>();
  for (const [status, count] of Object.entries(promises.statusCounts)) {
    const key = recordStatus(status);
    const prev = sums.get(key);
    sums.set(key, { label: prev?.label ?? statusLabel(status), count: (prev?.count ?? 0) + count });
  }
  return {
    person,
    total: promises.total,
    counts: BAR_ORDER.filter((s) => (sums.get(s)?.count ?? 0) > 0).map((s) => ({ status: s, ...sums.get(s)! })),
    rows: promises.promises.map(manifestoRow),
  };
}

// ---- 18 Promise

/** The person fields the record pages read (a LivePerson, or the dev preview's sample person). */
export type RecordPerson = Pick<LivePerson, "id" | "slug" | "name" | "parents" | "chain">;

export type LivePromise = {
  person: RecordPerson;
  promise: ManifestoRow;
  sources: LiveSourceRecord[];
  /** "Manifesto 2026 · page 14": not on the API yet, only in the dev preview. */
  source?: Localized;
  /** "The project behind it": not on the API yet, only in the dev preview. */
  project?: { href: string; title: Localized; caption: Localized; status: RecordStatus; statusLabel: Localized };
  /** Figma sample data (npm run dev only): the page says so. */
  preview?: boolean;
};

export async function loadPromise(personId: string, promiseId: string): Promise<LivePromise | null> {
  const [person, promise] = await Promise.all([loadPerson(personId), getPromise(promiseId)]);
  // Another person's promise under this person's URL is a 404, never shown as theirs.
  if (!person || !promise || promise.person?.id !== personId) return null;
  return { person, promise: manifestoRow(promise), sources: await sourcesOf([promise.title]) };
}

// ---- 19 Project

export type LiveProject = {
  title: Localized;
  status: RecordStatus;
  statusLabel: Localized;
  fund: Localized | null;
  sanctionedPaise: number | null;
  releasedPaise: number | null;
  sources: LiveSourceRecord[];
  /** Below: not on the API yet (a work has no place or approvals), only in the dev preview. */
  place?: { name: Localized; href: string; projectsHref: string; chain: ChainEntry[] };
  location?: Localized;
  steps?: { recommended: Localized; approved: Localized; carried: Localized };
  sanctionedAwaiting?: boolean;
  releasedAwaiting?: boolean;
  /** Figma sample data (npm run dev only): the page says so. */
  preview?: boolean;
};

export async function loadProject(workId: string): Promise<LiveProject | null> {
  const work = await getWork(workId);
  if (!work) return null;
  return {
    title: localizeFact(work.title, liveCopy.notAddedYet),
    status: recordStatus(work.status),
    statusLabel: statusLabel(work.status),
    fund: work.fund ? localize(work.fund.name) : null,
    sanctionedPaise: work.sanctioned_paise,
    releasedPaise: work.released_paise,
    sources: await sourcesOf([work.title]),
  };
}

// ---- 20 Funds and debt

export type FundBar = {
  id: string;
  fund: Localized;
  paise: number;
  /** received / sanctioned / allocated: the most advanced figure published. */
  verb: Localized;
  awaitingVerification: boolean;
};

export type LiveFunds = {
  place: LocalBodyPlace;
  kind: "municipality" | "corporation" | "panchayat";
  /** Financial years with figures, oldest first ("2024-25"), each with its bars. */
  years: { key: string; bars: FundBar[] }[];
  debt: { paise: number; awaitingVerification: boolean } | null;
  sources: LiveSourceRecord[];
};

/** 2026 → "2026-27". */
export function financialYear(start: number): string {
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

export async function loadFunds(slug: string): Promise<LiveFunds | null> {
  const [entry, item] = await Promise.all([loadPlace(slug), findPlaceBySlug(slug)]);
  if (!entry || !item || (entry.kind !== "municipality" && entry.kind !== "corporation" && entry.kind !== "panchayat")) return null;
  const [funds, loans] = await Promise.all([getFunds(item.id), getLoans(item.id)]);

  const byYear = new Map<number, FundBar[]>();
  const facts: (Fact<unknown> | null)[] = [];
  for (const p of funds.positions) {
    const [fact, verb] = p.released_paise
      ? [p.released_paise, liveCopy.records.received]
      : p.sanctioned_paise
        ? [p.sanctioned_paise, liveCopy.funds.sanctioned]
        : [p.allocated_paise, liveCopy.funds.allocated];
    const paise = factValue(fact);
    if (paise === null) continue;
    facts.push(fact);
    const bars = byYear.get(p.financial_year_start) ?? [];
    bars.push({ id: p.id, fund: localize(p.fund.name), paise, verb, awaitingVerification: awaitsCheck(fact) });
    byYear.set(p.financial_year_start, bars);
  }
  const debtFacts = loans.loans.map((l) => l.outstanding_paise);

  return {
    place: entry.place,
    kind: entry.kind,
    years: [...byYear].sort(([a], [b]) => a - b).map(([start, bars]) => ({ key: financialYear(start), bars })),
    debt: loans.debt
      ? { paise: loans.debt.outstanding_paise, awaitingVerification: debtFacts.some((f) => awaitsCheck(f)) }
      : null,
    sources: await sourcesOf([...facts, ...debtFacts]),
  };
}
