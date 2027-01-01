import { cache } from "react";
import type { Lang, Localized } from "@/lib/i18n";
import { routes, withQuery } from "@/lib/routes";
import type { LocalBodyPlace } from "@/data/places";
import type { SourceRecord } from "@/data/records";
import type { WorkRating } from "@/lib/reader";
import { partySlugs } from "@/lib/party/page";
import { frontOf } from "@/lib/person/promises";
import { MP_FUND } from "@/lib/person/fund-summary";
import { liveCopy, occupationLabel } from "@/data/live-copy";
import { awaitsCheck, factValue, langsOf, localize, localizeFact } from "../format";
import { fundAmounts, type FundAmount } from "../fund-amounts";
import {
  findPlaceBySlug,
  getAffidavit,
  getFunds,
  getPerson,
  getPlace,
  getLoans,
  getPromise,
  getWork,
  getWorkRating,
  listAffidavits,
  listManifestos,
  listObservations,
  listPromises,
  placeIndex,
} from "../services";
import { isApiPersonId, placeSlug } from "../slugs";
import type { Fact, LangMap, ManifestoApi, Observation, PromiseApi, PromiseRecordApi, WorkDetail } from "../types";
import { coverageReason, FUND_DATASETS, localBodyIdOf, theirManifestos, topicLabel, type ChainEntry } from "./common";
import { loadPerson, type LivePerson } from "./person";
import { loadPlace } from "./places";
import { loadSourceRecord, sourcesFromCards, type LiveSourceRecord } from "./source";

/**
 * V6 Records (Figma 16-21) from the PAP API (v1.2). Every value is the API's; a value it does not have stays null and
 * the page says "Not added yet". Documents are the API's source cards (v1.2 §2.2), else the records the facts cite.
 */

/** The four status colours of Design System V6 · 09 (Completed, In progress, Not started, Stalled). */
export type RecordStatus = "done" | "going" | "idle" | "stalled";

const statusOf: Record<string, RecordStatus> = {
  completed: "done",
  in_progress: "going",
  modified: "going",
  stalled: "stalled",
  dropped: "stalled",
  no_record: "idle",
};

function recordStatus(status: string): RecordStatus {
  return statusOf[status] ?? "idle";
}

/** API status → its label; an unknown status shows "No official record yet", never a guess. */
export function statusLabel(status: string): Localized {
  return liveCopy.projects.status[status] ?? liveCopy.projects.status.no_record;
}

/** The distinct source records cited by these facts, read from GET /records/{hash12} (missing ones dropped). */
async function sourcesOf(facts: (Fact<unknown> | null | undefined)[]): Promise<LiveSourceRecord[]> {
  const hashes = [...new Set(facts.filter((f): f is Fact<unknown> => !!f?.source).map((f) => f.source))];
  const records = await Promise.all(hashes.map((h) => loadSourceRecord(h)));
  return records.filter((r): r is LiveSourceRecord => !!r);
}

/** The person fields the record pages read. */
export type RecordPerson = Pick<LivePerson, "id" | "slug" | "name" | "parents" | "chain">;

/** A manifesto the person stood on, and whose it is when not their own ("INC", "UDF"). */
type StoodOnManifesto = ManifestoApi & { front?: LangMap | null };

/**
 * The manifestos that are a person's, newest election first: their own (issuer = the person) and their party's for
 * their seat (GET /manifestos?issuer={party}&place={seat}, v1.2 §5.1). Promises name a manifesto, never a person.
 */
async function personManifestos(person: LivePerson): Promise<StoodOnManifesto[]> {
  const [detail, manifestos] = await Promise.all([getPerson(person.id), listManifestos(undefined)]);
  if (!detail) return [];
  return theirManifestos(detail, manifestos)
    .map((m) => ({ ...m, front: frontOf(m) }))
    .sort((a, b) => (b.election?.year ?? 0) - (a.election?.year ?? 0));
}

// ---- 17 Manifesto

export type ManifestoRow = {
  id: string;
  title: Localized;
  /** The languages the promise text is on record in: `title` holds one copied into the other. */
  titleLangs: Lang[];
  topic: Localized | null;
  status: RecordStatus;
  statusLabel: Localized;
  /** The promise text awaits a check (the "?" mark). */
  titleAwaiting?: boolean;
};

export type LiveManifesto = {
  person: RecordPerson;
  total: number;
  /** Status counts in the bar's order; only statuses with promises. */
  counts: { status: RecordStatus; label: Localized; count: number }[];
  rows: ManifestoRow[];
  /** The party or front whose manifesto it is ("INC"); absent when it is the person's own. */
  front?: Localized;
  /** The line under the title. */
  summary?: Localized;
  summaryAwaiting?: boolean;
  /** Year pills (2026 · current, 2021 · past). */
  years?: { label: Localized; href: string; current: boolean }[];
};

function manifestoRow(p: PromiseApi): ManifestoRow {
  return {
    id: p.id,
    title: localizeFact(p.text, liveCopy.notAddedYet),
    titleLangs: langsOf(p.text?.value),
    titleAwaiting: awaitsCheck(p.text),
    topic: topicLabel(p.topic),
    status: recordStatus(p.status),
    statusLabel: statusLabel(p.status),
  };
}

const BAR_ORDER: RecordStatus[] = ["done", "going", "idle", "stalled"];

/**
 * 17 Manifesto: one of the manifestos the person stood on (`year` = its election year, else the newest) and all its
 * promises (GET /promises?manifesto=). Counts are worked out from the rows shown, so they match the list.
 * shortcut: reads the whole manifesto (up to 1,289 promises), as its status filter works on the rows in the browser;
 * office holders use their paged Manifesto tab instead. Page it here (server-side status filter) if candidates' pages
 * get heavy.
 */
export async function loadManifesto(personId: string, year?: string): Promise<LiveManifesto | null> {
  const person = await loadPerson(personId);
  if (!person) return null;
  const manifestos = await personManifestos(person);
  const chosen = manifestos.find((m) => String(m.election?.year) === year) ?? manifestos[0];
  const promises = chosen ? await listPromises(undefined, chosen.id) : [];

  const sums = new Map<RecordStatus, { label: Localized; count: number }>();
  for (const p of promises) {
    const key = recordStatus(p.status);
    const prev = sums.get(key);
    sums.set(key, { label: prev?.label ?? statusLabel(p.status), count: (prev?.count ?? 0) + 1 });
  }
  const years = manifestos.filter((m) => m.election);
  return {
    person,
    total: promises.length,
    counts: BAR_ORDER.filter((s) => (sums.get(s)?.count ?? 0) > 0).map((s) => ({ status: s, ...sums.get(s)! })),
    rows: promises.map(manifestoRow),
    front: chosen?.front ? localize(chosen.front) : undefined,
    summary: chosen?.title ? localizeFact(chosen.title) : undefined,
    summaryAwaiting: awaitsCheck(chosen?.title),
    years:
      years.length > 1
        ? years.map((m) => ({
            label: { en: String(m.election!.year), ml: String(m.election!.year) },
            href: withQuery(routes.manifesto(personId), { year: String(m.election!.year) }),
            current: m === chosen,
          }))
        : undefined,
  };
}

// ---- 18 Promise

export type LivePromise = {
  /** Whose page it is on; absent at the promise's own address (/promise/[id]). */
  person?: RecordPerson;
  /** Who made it (a party, a front or a person), at the promise's own address. */
  issuer?: { name: Localized; href?: string };
  promise: ManifestoRow;
  /** The party or front whose manifesto it is from ("INC"); absent when it is the person's own. */
  front?: Localized;
  sources: SourceRecord[];
  /** "Manifesto 2026 · page 14". */
  source?: Localized;
  /** "The project behind it": the first work an official record links it to. */
  project?: { href: string; title: Localized; caption: Localized; status: RecordStatus; statusLabel: Localized };
  /** Documented progress of a promise with a number (v1.2 §8.1): "120 of 500 homes", the bar's share (0–1). */
  progress?: { label: Localized; share: number | null };
  /** The government's own statements, shown beside the status and never merged into it (§2.5). */
  statements?: { id: string; text: Localized; by: Localized | null; on: string | null; source: SourceRecord | null; awaiting?: boolean }[];
};

/** 18 Promise. A promise outside the person's manifestos under their URL is a 404, never shown as theirs. */
export const loadPromise = cache(async (personId: string, promiseId: string): Promise<LivePromise | null> => {
  const [person, promise] = await Promise.all([loadPerson(personId), getPromise(promiseId)]);
  if (!person || !promise) return null;
  const manifesto = (await personManifestos(person)).find((m) => m.id === promise.manifesto_id);
  if (!manifesto) return null;
  return { ...(await promiseEntry(promise)), person, front: manifesto.front ? localize(manifesto.front) : undefined };
});

/** 18 Promise at its own address, whoever made it: a party's or front's promise belongs to no one person (#136). */
export const loadPromiseById = cache(async (promiseId: string): Promise<LivePromise | null> => {
  const promise = await getPromise(promiseId);
  if (!promise) return null;
  const [entry, issuer] = await Promise.all([promiseEntry(promise), promiseIssuer(promise.issuer)]);
  return { ...entry, issuer };
});

/** The issuer's name, linked to their page when it can be found. */
async function promiseIssuer(issuer: PromiseApi["issuer"]): Promise<LivePromise["issuer"]> {
  if (!issuer?.name) return undefined;
  const name = localize(issuer.name);
  if (!issuer.id) return { name };
  if (isApiPersonId(issuer.id)) return { name, href: routes.person(issuer.id) };
  const slug = (await partySlugs()).get(issuer.id);
  return { name, href: slug ? routes.party(slug) : undefined };
}

/** What a promise's page shows wherever it is opened. */
async function promiseEntry(promise: PromiseRecordApi): Promise<LivePromise> {
  const timeline = promise.timeline ?? [];
  const work = timeline.find((e) => e.work)?.work ?? (promise.evidence[0] && { id: promise.evidence[0].work_id, title: promise.evidence[0].title, status_code: promise.evidence[0].status_code });
  const progress = promise.progress;
  const unit = progress?.unit ? (liveCopy.records.units[progress.unit] ?? { en: progress.unit, ml: progress.unit }) : { en: "", ml: "" };
  const manifestoTitle = promise.manifesto?.title ? localize(promise.manifesto.title) : null;
  const sources = sourcesFromCards(timeline.map((e) => e.source));

  return {
    promise: manifestoRow(promise),
    sources: sources.length > 0 ? sources : await sourcesOf([promise.text]),
    source: manifestoTitle && promise.manifesto_page ? liveCopy.records.manifestoPage(manifestoTitle, promise.manifesto_page) : (manifestoTitle ?? undefined),
    project: work
      ? {
          href: routes.project(work.id),
          title: localize(work.title, liveCopy.notAddedYet),
          caption: liveCopy.records.linkedWork,
          status: recordStatus(work.status_code),
          statusLabel: statusLabel(work.status_code),
        }
      : undefined,
    progress: progress
      ? { label: liveCopy.records.progress(progress.documented_quantity, progress.target_quantity, unit), share: progress.share }
      : undefined,
    statements: (promise.government_statements ?? []).map((g) => ({
      id: g.id,
      text: localizeFact(g.statement, liveCopy.notAddedYet),
      by: g.issued_by ? localizeFact(g.issued_by) : null,
      on: factValue(g.issued_on),
      source: g.source ? sourcesFromCards([g.source])[0] : null,
      awaiting: [g.statement, g.issued_by, g.issued_on].some((f) => awaitsCheck(f)),
    })),
  };
}

// ---- 19 Project

/** A site check of a work (v1.2 §6): what the team saw, labelled as an observation beside the official figures. */
/** `awaiting`: a value of the check (what was seen, when, the stage, % done) awaits a check (the "?" mark). */
export type SiteCheck = { id: string; on: string | null; text: Localized; stage: Localized | null; donePct: number | null; awaiting?: boolean };

export function siteCheck(o: Observation): SiteCheck {
  const stage = factValue(o.stage_seen);
  return {
    id: o.id,
    on: factValue(o.observed_on),
    text: localizeFact(o.observation, liveCopy.notAddedYet),
    stage: stage ? (liveCopy.records.stage[stage] ?? { en: stage, ml: stage }) : null,
    donePct: factValue(o.work_done_pct),
    awaiting: [o.observation, o.observed_on, o.stage_seen, o.work_done_pct].some((f) => awaitsCheck(f)),
  };
}

export type LiveProject = {
  /** The API work ID: ratings and comments are about it. */
  id?: string;
  /** The public opinion summary; null when it could not be read or is switched off (the box is hidden). */
  rating?: WorkRating | null;
  title: Localized;
  /** The title awaits a check (the "?" mark). */
  titleAwaiting?: boolean;
  /** The 12-character IDs of the documents the title and the amounts come from (#63). */
  titleSource?: string;
  sanctionedSource?: string;
  releasedSource?: string;
  spentSource?: string;
  status: RecordStatus;
  statusLabel: Localized;
  fund: Localized | null;
  sanctionedPaise: number | null;
  releasedPaise: number | null;
  /** Money paid out so far (API `spent_paise`, #101). */
  spentPaise?: number | null;
  spentAwaiting?: boolean;
  /** Every step of the work (sanction, payments, completion report), oldest first, each with its document (#101). */
  trail?: ProjectStep[];
  sources: SourceRecord[];
  /** v1.2 site checks, newest first. */
  siteChecks?: SiteCheck[];
  /** The work's seat or local body (API `places`; a ward's work shows its local body). */
  place?: { name: Localized; href: string; worksHref: string; chain: ChainEntry[] };
  /** The official record names no place for the work (API `place_not_stated`), and whether that awaits a check. */
  noPlace?: { awaiting: boolean };
  /** Where the work is (v1.2 `location_description`). */
  location?: Localized;
  locationAwaiting?: boolean;
  /**
   * Who pays and who approved; a step the API does not name is null ("Not added yet"). `approved` is always null: the
   * API has no approver field, and a source card's issued_by is the document's publisher, not the approver (#95).
   */
  steps?: { recommended: Localized | null; approved: Localized | null; carried: Localized | null };
  sanctionedAwaiting?: boolean;
  releasedAwaiting?: boolean;
};

/** One step of a work's paper trail, as the project page lists it. */
type ProjectStep = { type: string; label: Localized; on: string | null; paise: number | null; source: string | null; awaiting: boolean };

/** Step type codes (API reference, `money_event.event_type_code`); an unknown code reads as its words. */
const stepLabel = (type: string): Localized =>
  liveCopy.records.step[type] ?? { en: type.charAt(0).toUpperCase() + type.slice(1).replaceAll("_", " "), ml: type.replaceAll("_", " ") };

/** Payment steps: the spent amount is their sum, so its document is the one payment that states all of it. */
const PAYMENTS = ["other_payment", "running_bill", "final_bill"];

/** Orders that state a sanctioned amount; `sanctioned_paise` is the latest such amount (API changelog). */
const SANCTION_ORDERS = ["administrative_sanction", "technical_sanction", "revised_order", "work_order"];

/**
 * The document of the latest paper-trail event of these types that states exactly this amount. An amount that is a
 * sum of several events (released money over two releases) has no single document: undefined, the Source box covers it.
 */
export function amountSource(trail: WorkDetail["paper_trail"], types: string[], paise: number | null): string | undefined {
  if (paise === null) return undefined;
  return trail?.findLast((e) => types.includes(e.type) && e.amount_paise?.value === paise)?.amount_paise?.source ?? undefined;
}

export const loadProject = cache(async (workId: string): Promise<LiveProject | null> => {
  const work = await getWork(workId);
  if (!work) return null;
  const cards = sourcesFromCards(work.sources ?? []);
  // An answer cached before v1.2 has no site_checks: read them from GET /observations?work=.
  const [checks, place, rating] = await Promise.all([
    work.site_checks ?? listObservations("work", workId, "work_site_check"),
    // The place link is optional: a failed place list hides it instead of failing the page (#57).
    projectPlace(work.places ?? []).catch(() => undefined),
    // Opinion never holds the page up: any failure hides the box.
    getWorkRating(workId).catch(() => null),
  ]);
  return {
    id: work.id,
    rating: rating?.shown ? rating : null,
    place,
    steps: {
      recommended: work.proposed_by ? localize(work.proposed_by.name) : null,
      approved: null,
      carried: work.carried_out_by ? localize(work.carried_out_by) : null,
    },
    title: localizeFact(work.title, liveCopy.notAddedYet),
    titleAwaiting: awaitsCheck(work.title),
    titleSource: work.title?.source ?? undefined,
    sanctionedSource: amountSource(work.paper_trail, SANCTION_ORDERS, work.sanctioned_paise),
    releasedSource: amountSource(work.paper_trail, ["release"], work.released_paise),
    spentSource: amountSource(work.paper_trail, PAYMENTS, work.spent_paise),
    status: recordStatus(work.status),
    statusLabel: statusLabel(work.status),
    // The API names schemes in English only: MPLADS gets the site's Malayalam name (the work's own title has none).
    fund: work.fund ? { ...localize(work.fund.name), ...(work.fund.group === MP_FUND && !work.fund.name.ml && { ml: liveCopy.records.mpladsName.ml }) } : null,
    sanctionedPaise: work.sanctioned_paise,
    releasedPaise: work.released_paise,
    spentPaise: work.spent_paise,
    spentAwaiting: work.paper_trail?.some((e) => PAYMENTS.includes(e.type) && awaitsCheck(e.amount_paise)) ?? false,
    trail: (work.paper_trail ?? []).map((e) => ({
      type: e.type,
      label: stepLabel(e.type),
      on: e.on,
      paise: factValue(e.amount_paise),
      source: e.amount_paise?.source ?? e.source,
      awaiting: awaitsCheck(e.amount_paise),
    })),
    sources: cards.length > 0 ? cards : await sourcesOf([work.title]),
    siteChecks: checks.map(siteCheck),
    noPlace: factValue(work.place_not_stated ?? null) ? { awaiting: awaitsCheck(work.place_not_stated ?? null) } : undefined,
    location: work.location_description ? localizeFact(work.location_description) : undefined,
    locationAwaiting: awaitsCheck(work.location_description),
  };
});

/** A place's chain for another page: its "#wards" and "#local-bodies" links name sections of the place's own page (#179). */
function chainOffPage(chain: ChainEntry[], slug: string): ChainEntry[] {
  return chain.map((entry) => (entry.href?.startsWith("#") ? { ...entry, href: `${routes.place(slug)}${entry.href}` } : entry));
}

/** The first of a work's places with a V6 page: a seat or local body (a ward counts as its local body). */
async function projectPlace(places: NonNullable<WorkDetail["places"]>): Promise<LiveProject["place"]> {
  const { byId } = await placeIndex();
  const item = places.map((p) => byId.get(p.type === "ward" ? localBodyIdOf(p.id) : p.id)).find((p) => !!p);
  if (!item) return undefined;
  const slug = placeSlug(item);
  const entry = await loadPlace(slug);
  return entry ? { name: entry.place.name, href: routes.place(slug), worksHref: routes.projects({ place: slug }), chain: chainOffPage(entry.place.chain, slug) } : undefined;
}

// ---- 16 Full declaration

/** One value from the affidavit and whether it awaits a second check (the "?" mark). */
type Declared = { value: Localized; awaiting: boolean };

export type LiveDeclaration = {
  /** "Kalamassery Assembly 2026": the election it was filed for. */
  election: Localized | null;
  personal: { id: "name" | "age" | "occupation"; value: Declared }[];
  education: { id: string; title: Localized; year: string | null; awaiting?: boolean }[];
  highestEducation: Localized | null;
  /** Totals worked out by the API from the asset and liability lines (paise); null when no line of that kind. */
  money: { id: "movable" | "immovable" | "liabilities"; paise: number | null; awaiting: boolean }[];
  /** Every asset and liability line is the candidate's own, so the totals hold nobody else's money. */
  moneyOwnOnly: boolean;
  cases: { id: string; number: string; court: Localized | null; sections: string | null; status: Localized; courtCheck: Localized | null; awaiting?: boolean }[];
  /** The totals the affidavit states, beside its list of cases; null when it does not say. The two can differ. */
  declaredCaseCount: number | null;
  declaredConvictionCount: number | null;
  /** One of the two totals awaits a check. */
  declaredCountsAwaiting?: boolean;
  source: SourceRecord | null;
};

const caseStatusLabel = (code: string | null): Localized =>
  (code && liveCopy.records.caseStatus[code]) || liveCopy.records.caseStatus.other;

/** 16 Full declaration: the person and their latest affidavit (GET /affidavits?person=, then /affidavits/{id}). */
export async function loadDeclaration(personId: string): Promise<{ person: LivePerson; declaration: LiveDeclaration | null } | null> {
  const person = await loadPerson(personId);
  if (!person) return null;
  const latest = person.declarationId ?? (await listAffidavits(personId))[0]?.id ?? null;
  const a = latest ? await getAffidavit(latest) : null;
  if (!a) return { person, declaration: null };

  const lines = [...a.assets.filter((l) => !l.is_subtotal), ...a.liabilities].map((l) => l.amount_paise);
  // The API's totals leave subtotal lines out (no double count), so an affidavit loaded as subtotals only came back
  // null ("Not added yet") although the amounts are declared: then the declared subtotals of that kind are the total.
  const assetTotal = (kind: "movable" | "immovable", total: number | null) => {
    const subtotals = a.assets.filter((l) => l.kind === kind && l.is_subtotal && factValue(l.amount_paise) !== null);
    if (total !== null || subtotals.length === 0) return { paise: total, awaiting: lines.some((f) => awaitsCheck(f)) };
    return {
      paise: subtotals.reduce((sum, l) => sum + factValue(l.amount_paise)!, 0),
      awaiting: subtotals.some((l) => awaitsCheck(l.amount_paise)),
    };
  };
  const owners = [...a.assets, ...a.liabilities].map((l) => l.owner);
  const age = factValue(a.age);
  const name = factValue(a.name_in_affidavit);
  const occupation = factValue(a.occupation);
  const personal: LiveDeclaration["personal"] = [];
  // The form gives the name in English only: the Malayalam page shows the person's own Malayalam name, when on record.
  const nameMl = person.name.ml !== person.name.en ? person.name.ml : name;
  if (name) personal.push({ id: "name", value: { value: { en: name, ml: nameMl || name }, awaiting: awaitsCheck(a.name_in_affidavit) } });
  if (age !== null) personal.push({ id: "age", value: { value: { en: String(age), ml: String(age) }, awaiting: awaitsCheck(a.age) } });
  if (occupation) personal.push({ id: "occupation", value: { value: localize(occupationLabel(occupation)), awaiting: awaitsCheck(a.occupation) } });
  const highest = factValue(a.highest_education);

  return {
    person,
    declaration: {
      election: a.election ? localize(a.election.name) : null,
      personal,
      education: a.education.map((e) => {
        const what = factValue(e.qualification);
        const where = factValue(e.institution);
        const parts = [what && localize(what), where && localize(where)].filter((p): p is Localized => !!p);
        return {
          id: e.id,
          title: parts.length ? { en: parts.map((p) => p.en).join(", "), ml: parts.map((p) => p.ml).join(", ") } : liveCopy.notAddedYet,
          year: factValue(e.year),
          awaiting: [e.qualification, e.institution, e.year].some((f) => awaitsCheck(f)),
        };
      }),
      highestEducation: highest ? (liveCopy.records.education[highest] ?? { en: highest, ml: highest }) : null,
      money: [
        { id: "movable", ...assetTotal("movable", a.totals.movable_paise) },
        { id: "immovable", ...assetTotal("immovable", a.totals.immovable_paise) },
        { id: "liabilities", paise: a.totals.liabilities_paise, awaiting: a.liabilities.some((l) => awaitsCheck(l.amount_paise)) },
      ],
      moneyOwnOnly: owners.length > 0 && owners.every((o) => o === "self"),
      cases: a.cases.map((c) => {
        const check = c.court_check;
        const checked = check ? factValue(check.status) : null;
        return {
          id: c.id,
          number: factValue(c.case_number) ?? "—",
          court: c.court ? localizeFact(c.court) : null,
          sections: factValue(c.sections),
          status: caseStatusLabel(factValue(c.declared_status)),
          awaiting: [c.case_number, c.court, c.sections, c.declared_status].some((f) => awaitsCheck(f)),
          courtCheck:
            check && checked
              ? {
                  en: `Court record, checked ${check.checked_on ?? "—"}: ${caseStatusLabel(checked).en}${check.next_hearing_on ? `, next hearing ${check.next_hearing_on}` : ""}`,
                  ml: `കോടതി രേഖ, ${check.checked_on ?? "—"} പരിശോധിച്ചത്: ${caseStatusLabel(checked).ml}${check.next_hearing_on ? `, അടുത്ത വാദം ${check.next_hearing_on}` : ""}`,
                }
              : null,
        };
      }),
      declaredCaseCount: factValue(a.declared_case_count),
      declaredConvictionCount: factValue(a.declared_conviction_count),
      declaredCountsAwaiting: awaitsCheck(a.declared_case_count) || awaitsCheck(a.declared_conviction_count),
      source: a.source ? sourcesFromCards([a.source])[0] : null,
    },
  };
}

/** What a person's page shows of their declaration; "failed": it did not load, which must not read as "not added yet" (#103). */
export type ProfileDeclaration = LiveDeclaration | "failed" | null;

/** The declaration as one part of a person's page: a failed load hides that part only, not the person. */
export async function loadProfileDeclaration(personId: string): Promise<ProfileDeclaration> {
  try {
    return (await loadDeclaration(personId))?.declaration ?? null;
  } catch (error) {
    console.error(`[person] The declaration of ${personId} did not load:`, error);
    return "failed";
  }
}

// ---- 20 Funds and debt

export type FundBar = {
  id: string;
  /** The fund scheme, for the scheme chips (?scheme=). */
  schemeId: string;
  fund: Localized;
  /** What the bar draws. */
  paise: number;
  /** received / sanctioned / allocated: the first published of BAR_AMOUNTS. */
  verb: Localized;
  awaitingVerification: boolean;
  asOf: string | null;
  /** All four amounts, for the table under the bars (#135). */
  amounts: FundAmount[];
};

export type LiveFunds = {
  place: LocalBodyPlace;
  kind: "municipality" | "corporation" | "panchayat";
  /** Financial years with figures, oldest first ("2024-25"), each with its bars. */
  years: { key: string; bars: FundBar[] }[];
  debt: { paise: number; awaitingVerification: boolean } | null;
  /** Why fund amounts or loans are missing (coverage register); null: "Not added yet". */
  missing: { funds: Localized | null; loans: Localized | null };
  sources: LiveSourceRecord[];
};

/** 2026 → "2026-27". */
function financialYear(start: number): string {
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

/** The amount a bar draws: the money received, else sanctioned, else allocated; spent only when nothing else is known. */
const BAR_AMOUNTS = [
  ["released", liveCopy.records.received],
  ["sanctioned", liveCopy.funds.sanctioned],
  ["allocated", liveCopy.funds.allocated],
  ["spent", liveCopy.funds.spent],
] as const;

export async function loadFunds(slug: string): Promise<LiveFunds | null> {
  const [entry, item] = await Promise.all([loadPlace(slug), findPlaceBySlug(slug)]);
  if (!entry || !item || (entry.kind !== "municipality" && entry.kind !== "corporation" && entry.kind !== "panchayat")) return null;
  const [funds, loans, detail] = await Promise.all([getFunds(item.id), getLoans(item.id), getPlace(item.id)]);

  const byYear = new Map<number, FundBar[]>();
  const facts: (Fact<unknown> | null)[] = [];
  // One bar per fund and year: a statement a newer one replaced is history, not another amount.
  for (const p of funds.positions.filter((x) => x.is_latest)) {
    const amounts = fundAmounts(p);
    const [drawn] = BAR_AMOUNTS.flatMap(([kind, verb]) =>
      amounts.flatMap((a) => (a.kind === kind && a.paise !== null ? [{ paise: a.paise, verb, awaitingVerification: a.awaiting }] : [])),
    );
    if (!drawn) continue;
    facts.push(p.allocated_paise, p.sanctioned_paise, p.released_paise, p.spent_paise);
    const bars = byYear.get(p.financial_year_start) ?? [];
    bars.push({ id: p.id, schemeId: p.fund.id, fund: localize(p.fund.name), ...drawn, asOf: p.as_of, amounts });
    byYear.set(p.financial_year_start, bars);
  }
  const debtFacts = loans.loans.map((l) => l.outstanding_paise);

  return {
    place: { ...entry.place, chain: chainOffPage(entry.place.chain, slug) },
    kind: entry.kind,
    years: [...byYear].sort(([a], [b]) => a - b).map(([start, bars]) => ({ key: financialYear(start), bars })),
    debt: loans.debt?.outstanding_paise != null
      ? { paise: loans.debt.outstanding_paise, awaitingVerification: debtFacts.some((f) => awaitsCheck(f)) }
      : null,
    missing: { funds: coverageReason(detail?.coverage, FUND_DATASETS), loans: coverageReason(detail?.coverage, ["local_body_loans"]) },
    sources: await sourcesOf([...facts, ...debtFacts]),
  };
}
