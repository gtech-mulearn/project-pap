import { mapLocalized, type Localized } from "@/lib/i18n";
import { officeDates, officeOf, pastOfficeYears } from "@/lib/person/office";
import { routes } from "@/lib/routes";
import { partyAwaitsCheck, partyFromApi } from "@/data/parties";
import type { AssemblyConstituency, PlaceDistrict } from "@/data/places";
import { liveCopy, roleLabel, wardRoleFor } from "@/data/live-copy";
import { awaitsCheck, both, factValue, localize, localizeFact, officeTermRange } from "../format";
import { listPeople } from "../services";
import { placeSlug, wardSlug } from "../slugs";
import type {
  CoverageEntry,
  ElectionView,
  Level,
  ManifestoApi,
  ManifestoDetailApi,
  Office,
  PersonDetail,
  PlaceDetail,
  PlaceListItem,
  PlaceRef,
  PlaceType,
  PromiseApi,
  Representative,
} from "../types";

/**
 * Shared mapping from API records to the view data the place and person screens take
 * (types from data/places.ts).
 */

export type ChainEntry = AssemblyConstituency["chain"][number];
export type PersonRowData = AssemblyConstituency["people"][number];

/** Local body kind from an ID: ".../mty:252224" → "mty". */
export function localBodyTypeOf(id: string): string | null {
  return /\/(gp|mty|mcorp):[^/]+/.exec(id)?.[1] ?? null;
}

/** Ward number from a ward ID: ".../ward:12" → 12. */
export function wardNumberOf(id: string): number | null {
  const n = Number(/\/ward:(\d+)$/.exec(id)?.[1]);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** Local body ID from a ward ID. */
export function localBodyIdOf(wardId: string): string {
  return wardId.replace(/\/delimitation:[^/]+\/ward:[^/]+$/, "");
}

/** A place's name in both languages. Wards often have no name: "Ward 12". */
export function placeName(place: Pick<PlaceRef, "name" | "number">, type?: PlaceType | string): Localized {
  if (place.name) return localize(place.name);
  if (type === "ward" && place.number !== null) return liveCopy.ward(place.number);
  return localize(null, liveCopy.notAddedYet);
}

/** Label of an office's level: "Lok Sabha", "Assembly", "Municipality", "Ward". */
export function levelLabel(level: Level, placeId: string): Localized {
  if (level === "local_body_head") return liveCopy.localBodyTypes[localBodyTypeOf(placeId) ?? ""] ?? liveCopy.localBody;
  return liveCopy.levels[level];
}

/** The office's own name for a ward member is by local body kind (councillor / member). */
export function officeRole(rep: Pick<Representative, "level" | "role" | "for_place">): Localized {
  if (rep.level === "ward_member" && (!rep.role || rep.role === "ward_member")) return wardRoleFor(localBodyTypeOf(rep.for_place.id));
  return roleLabel(rep.role);
}

/** Avatar text of an office, as the Figma chains draw it ("MP", "ML", "CH", "MY", "PR", "WC"). */
const avatars: Record<string, string> = {
  mp: "MP",
  mla: "ML",
  chairperson: "CH",
  mayor: "MY",
  president: "PR",
  councillor: "WC",
  member: "WM",
};
export function officeAvatar(role: string): string {
  return avatars[role] ?? role.slice(0, 2).toUpperCase();
}

/** Site URL of a place reference, if the place is in the index (wards are found through their local body). */
export function placeHref(id: string, type: PlaceType | string, byId: Map<string, PlaceListItem>): string | undefined {
  if (type === "ward") {
    const lb = byId.get(localBodyIdOf(id));
    const slug = lb && wardSlug(lb.slug, id);
    return slug ? routes.ward(slug) : undefined;
  }
  const item = byId.get(id);
  return item ? routes.place(placeSlug(item)) : undefined;
}

/**
 * A chain pill for one representative: "LOK SABHA · Ernakulam / Hibi Eden". `current` = "You are here"; it still
 * links to the person's page, like every other representative's pill.
 * `shared`: slugs two people have (services sharedPersonSlugs); their link uses the API ID.
 */
export function chainEntry(rep: Representative, current = false, shared?: ReadonlySet<string>): ChainEntry {
  const label = levelLabel(rep.level, rep.for_place.id);
  const where = placeName(rep.for_place, rep.for_place.type);
  return {
    avatar: officeAvatar(rep.role),
    photo: rep.person.photo ?? null,
    party: partyFromApi(factValue(rep.party)),
    // Ward and local body names already say what they are ("Ward 12", "Kalamassery Municipality"): no type prefix.
    label:
      rep.level === "ward_member" || rep.level === "local_body_head"
        ? where
        : { en: `${label.en} · ${where.en}`, ml: `${label.ml} · ${where.ml}` },
    name: localize(rep.person.name),
    href: personHref(rep.person, rep, shared),
    ...(current ? { current: true } : {}),
  };
}

/**
 * A person's page: a sitting MLA's, MP's, local body head's or ward member's v6 page (/mla/…, /mp/…, /mayor/…,
 * /chairperson/…, /president/…, /councillor/…, /member/…) by slug, or by API ID when the slug is missing or in `shared`
 * (two people have it). Anyone else, former office holders and candidates, opens the v6 person route by API ID
 * (/candidate/pap-person:…), which moves someone holding another office now to that office's page.
 */
export function personHref(
  person: { id: string; slug?: string | null },
  office: { level: string; role?: string; is_current?: boolean },
  shared?: ReadonlySet<string>,
): string {
  const v6 = officeOf({ level: office.level, role: office.role ?? "" });
  if (v6 && office.is_current !== false) {
    return routes.office(v6, person.slug && !shared?.has(person.slug) ? person.slug : person.id);
  }
  return routes.person(person.id);
}

/** "You are here" pill when the place has no holder in the data. */
export function emptyChainEntry(avatar: string, label: Localized): ChainEntry {
  return { avatar, label, name: liveCopy.notAddedYet };
}

/** A person row for one representative: "ASSEMBLY / V.E Abdul Gafoor / MLA, Kalamassery / IUML". */
export function personRow(rep: Representative, shared?: ReadonlySet<string>): PersonRowData {
  const role = officeRole(rep);
  const where = placeName(rep.for_place, rep.for_place.type);
  return {
    href: personHref(rep.person, rep, shared),
    initials: officeAvatar(rep.role),
    photo: rep.person.photo ?? null,
    party: partyFromApi(factValue(rep.party)),
    partyAwaiting: partyAwaitsCheck(rep.party),
    label: levelLabel(rep.level, rep.for_place.id),
    name: localize(rep.person.name),
    role: { en: `${role.en}, ${where.en}`, ml: `${role.ml}, ${where.ml}` },
  };
}

/** An office's dates: "Since 4 Jun 2024" while held, its years ("2019 to 2024") once past; null without a term. */
export function officeTerm(o: Pick<Office, "term" | "start_on" | "end_on" | "is_current">): Localized | null {
  const start = factValue(o.start_on);
  const range = officeTermRange(o.term, start, o.end_on);
  if (!range) return null;
  const [from, end = null] = range.split("–");
  const term = { start: from, end };
  return both((lang) => (o.is_current ? officeDates(lang, { start, term }) : pastOfficeYears(lang, term)) ?? "");
}

/**
 * The day someone took office ("Since 21 Dec 2025") with its source, even when their council's end year is known.
 * A start without its day shows its year ("From 2025"), not the term's end, which that source does not state (#219).
 * Without a start: the term's years, which have no source of their own.
 */
export function officeStart(rep: Pick<Representative, "start_on" | "term">): NonNullable<PersonRowData["start"]> {
  const start = factValue(rep.start_on);
  const year = start?.match(/^\d{4}/)?.[0];
  if (year) {
    return {
      text: both((lang) => officeDates(lang, { start, term: { start: year, end: null } }) ?? ""),
      awaiting: awaitsCheck(rep.start_on),
      source: rep.start_on?.source ?? null,
    };
  }
  return { text: officeTerm({ ...rep, end_on: null, is_current: true }), awaiting: false, source: null };
}

/**
 * Rows of one level whose `term` is `term` (the election year), in the API's order. The people filters' `tenure`
 * also returns terms that only overlap by a year; this keeps the chosen election's term. Several rows for one term
 * (e.g. a by-election) are all kept. Rows take any `level` string, so the API's wider office levels fit too.
 */
export function ofTerm<T extends { level: string; term: string | null }>(rows: T[], level: Level, term: string): T[] {
  return rows.filter((r) => r.level === level && r.term === term);
}

/** The one district a place lies in; null for a seat that spans several, or when the API does not say (#246). */
export function districtOf({ district, districts }: Pick<PlaceDetail, "district" | "districts">): PlaceDistrict | null {
  const only = district ?? (districts?.length === 1 ? districts[0] : null);
  return only && { name: localize(only.name), slug: only.slug };
}

/** Representatives by level, in the API's order. */
export function byLevel(reps: Representative[], level: Level, placeId?: string) {
  return reps.filter((r) => r.level === level && (!placeId || r.for_place.id === placeId));
}

/** "2 municipalities", "4 grama panchayats" from a place summary's local body counts (Figma order). */
export function localBodyFacts(counts: Partial<Record<string, number>>): Localized[] {
  return (["mty", "mcorp", "gp"] as const)
    .filter((t) => (counts[t] ?? 0) > 0)
    .map((t) => ({ en: liveCopy.counts[t](counts[t]!, "en"), ml: liveCopy.counts[t](counts[t]!, "ml") }));
}

/** Localized from a count phrase helper. */
export function countText(fn: (n: number, lang: "en" | "ml") => string, n: number): Localized {
  return { en: fn(n, "en"), ml: fn(n, "ml") };
}

/** Joins Localized parts with " · " (or `separator`, e.g. ", " for a list of names). */
export function joinParts(parts: Localized[], separator = " · "): Localized {
  return mapLocalized((lang) => parts.map((p) => p[lang]).join(separator));
}

// ---- Assembly rows of the Lok Sabha page

/**
 * MLA names per assembly seat ID, from one /people request for all seats: the current MLAs, or with an Assembly
 * election the MLAs of its term. Several in one seat (e.g. a by-election) are listed in the API's order.
 */
export async function mlaNamesBySeat(view: ElectionView): Promise<Map<string, Localized>> {
  if (view.kind !== "assembly") {
    const mlas = await listPeople("mla");
    return new Map(mlas.filter((m) => m.is_current).map((m) => [m.place.id, localize(m.person.name)]));
  }
  const { electionType, tenure, term } = view.query;
  const bySeat = new Map<string, Localized[]>();
  for (const m of ofTerm(await listPeople("mla", electionType, tenure), "mla", term)) {
    bySeat.set(m.place.id, [...(bySeat.get(m.place.id) ?? []), localize(m.person.name)]);
  }
  return new Map([...bySeat].map(([seat, names]) => [seat, joinParts(names, ", ")]));
}

/**
 * The MLA part of an assembly row: "MLA: V.E Abdul Gafoor" now, "MLA 2021: P Rajeeve" for an Assembly
 * election's term ("No official record yet" when the API has no one for that term).
 */
export function mlaPart(name: Localized | null, view: ElectionView): Localized {
  switch (view.kind) {
    case "assembly":
      return liveCopy.memberOf(
        liveCopy.election.roleInTerm(liveCopy.roles.mla, view.year),
        name ?? liveCopy.election.noOfficialRecord,
      );
    default:
      return liveCopy.memberOf(liveCopy.roles.mla, name ?? liveCopy.notAddedYet);
  }
}

/** An assembly seat row: "Kalamassery / MLA: V.E Abdul Gafoor · 6 local bodies" → the seat's page. */
export function assemblyRow(ac: PlaceListItem, mla: Localized) {
  // 0 means none loaded yet (seats outside the first pilot), not "no local bodies".
  const bodies =
    ac.local_body_count > 0
      ? countText(liveCopy.counts.localBodies, ac.local_body_count)
      : liveCopy.memberOf(liveCopy.localBodies, liveCopy.notAddedYet);
  return {
    id: ac.id,
    icon: "pin" as const,
    title: localizeFact(ac.name),
    awaiting: awaitsCheck(ac.name),
    caption: joinParts([mla, bodies]),
    href: routes.place(placeSlug(ac)),
  };
}

/**
 * Why an empty section is empty, from the v1.2 coverage register (§10.4): the first of `datasets` with a state other
 * than "available" ("Requested by RTI", "Coming in a later phase", …), else `fallback` (no entry: "Not added yet").
 */
export function coverageText(coverage: CoverageEntry[] | undefined, datasets: string[], fallback: Localized): Localized {
  const entry = coverage?.find((c) => datasets.includes(c.dataset) && c.state !== "available");
  return (entry && liveCopy.coverage[entry.state]) || fallback;
}

/** The coverage register's datasets about a place's fund amounts. */
export const FUND_DATASETS = ["fund_totals", "fund_schemes"];

/** The register's reason for a gap ("Requested by RTI"), or null when it gives none beyond "Not added yet". */
export function coverageReason(coverage: CoverageEntry[] | undefined, datasets: string[]): Localized | null {
  const entry = coverage?.find((c) => datasets.includes(c.dataset) && !["available", "not_added_yet"].includes(c.state));
  return (entry && liveCopy.coverage[entry.state]) ?? null;
}

/**
 * The published manifestos a person stood on: GET /people/{id} `manifestos`, which names their own, their party's and
 * their front's (`via`; a front's is matched only there, as front membership is not public). An older answer without
 * that field falls back to those of an election they contested, issued by them or by the party they contested it for.
 */
export function theirManifestos(
  person: Pick<PersonDetail, "id" | "elections" | "manifestos">,
  manifestos: ManifestoApi[],
): ManifestoApi[] {
  if (person.manifestos) return person.manifestos;
  const partyIn = new Map(person.elections.map((e) => [e.election.id, factValue(e.party)?.id ?? null]));
  return manifestos.filter(
    (m) => m.election && partyIn.has(m.election.id) && !!m.issuer.id && [person.id, partyIn.get(m.election.id)].includes(m.issuer.id),
  );
}

/** A topic: the API's label when it sends one (it may be null, §2.6), else the code as words. */
export function topicLabel(topic: PromiseApi["topic"]): Localized | null {
  if (!topic?.code) return null;
  if (topic.label) return localize(topic.label);
  const text = topic.code.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
  return { en: text, ml: liveCopy.topics[topic.code] ?? text };
}

/** Topic codes with their promises over these manifestos, by name. */
export function topicCounts(manifestos: Pick<ManifestoDetailApi, "topics">[]) {
  const topics = new Map<string, { code: string; label: Localized; count: number }>();
  for (const { code, label, count } of manifestos.flatMap((m) => m.topics)) {
    const seen = topics.get(code);
    topics.set(code, { code, label: seen?.label ?? topicLabel({ code, label }) ?? { en: code, ml: code }, count: (seen?.count ?? 0) + count });
  }
  return [...topics.values()].sort((a, b) => a.label.en.localeCompare(b.label.en, "en"));
}
