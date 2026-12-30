import { consoleRoutes } from "@/lib/routes";
import type { FieldSpec, KindSpec } from "@/lib/staff/client";
import { CHILDREN, CODE_LABELS } from "./hints";

/**
 * The console's grouping of the API's record kinds (API reference Appendix B, in its order). Labels, fields and
 * whether a kind can be added always come from GET /kinds; this only says which group a kind sits in. A kind the API
 * adds later and that is not listed here shows under "Other", so nothing is hidden.
 */
export const CATEGORIES: { id: string; title: string; blurb: string; kinds: string[] }[] = [
  { id: "people", title: "People and offices", blurb: "Who holds or held a post, and their profile links.", kinds: ["person", "person_link", "office_term", "post", "legislature_term"] },
  { id: "elections", title: "Elections", blurb: "Elections, the seat contests in them and the candidates.", kinds: ["election", "contest", "candidacy"] },
  { id: "parties", title: "Parties and fronts", blurb: "Parties, alliances, which party is in which front, and party roles.", kinds: ["front", "party", "party_role", "front_membership", "party_position"] },
  {
    id: "places",
    title: "Places",
    blurb: "Seats, local bodies, wards, districts and how they overlap.",
    kinds: ["constituency", "local_body", "ward", "district", "local_body_district", "place_overlap", "pin_code_ward", "boundary"],
  },
  {
    id: "promises",
    title: "Manifestos and promises",
    blurb: "Manifestos, each promise, where it applies, evidence and government statements.",
    kinds: ["manifesto", "promise", "promise_place", "evidence_link", "government_claim"],
  },
  { id: "works", title: "Works and site checks", blurb: "Projects, their paper trail of orders and payments, places and site checks.", kinds: ["work", "money_event", "work_place", "field_observation"] },
  { id: "funds", title: "Funds and loans", blurb: "Fund schemes, fund statements and the loans of local bodies.", kinds: ["fund_scheme", "fund_position", "loan"] },
  {
    id: "declarations",
    title: "Declarations",
    blurb: "Candidates' sworn affidavits (Form 26): education, assets, liabilities and cases.",
    kinds: ["affidavit", "affidavit_education", "affidavit_asset", "affidavit_liability", "affidavit_case"],
  },
  { id: "councils", title: "Councils", blurb: "Local council meetings and the decisions in their minutes.", kinds: ["council_meeting", "council_decision"] },
  { id: "sources", title: "Sources and reference", blurb: "Source documents and links, images, and organisations such as departments and lenders.", kinds: ["source_record", "entity_image", "organisation"] },
];

/**
 * Kinds left out of the side menu (admin notes D11–D25, N44 summary): each is added inside its parent's page instead
 * (hints.ts CHILDREN), or uploaded there (images, boundaries). Their tables still open from links and search.
 */
const MENU_HIDDEN = new Set([
  "person_link", "contest", "candidacy", "front_membership", "party_role", "party_position",
  "ward", "local_body_district", "place_overlap", "pin_code_ward", "boundary",
  "promise_place", "evidence_link", "money_event", "work_place",
  "affidavit_education", "affidavit_asset", "affidavit_liability", "affidavit_case",
  "council_decision", "entity_image",
]);

/** Menu pages that list records but have no Add button: their records are added from another page (D11, D21, D23, D24, D29). */
const LIST_ONLY = new Set(["office_term", "promise", "affidavit", "council_meeting", "source_record"]);

export const inMenu = (code: string) => !MENU_HIDDEN.has(code);

/** Whether a kind's own table page offers "+ Add" (otherwise it is added from a parent's page or a Source box). */
export const addedOnOwnPage = (code: string) => !MENU_HIDDEN.has(code) && !LIST_ONLY.has(code);

/** The kinds whose page a record of `code` is added from, e.g. office_term → ["person"]. */
/** A section of a record page that is the record's own (added and changed there), not a record that only links back to it. */
export const ownSection = (parentKind: string, kind: string, via: string) => (CHILDREN[parentKind] ?? []).some((c) => c.kind === kind && c.field === via);
export const parentKindsOf = (code: string) => Object.keys(CHILDREN).filter((parent) => CHILDREN[parent].some((c) => c.kind === code));

/** Where the menu sends a kind: the Person item opens the People page, which has the completeness bars (N1, N9). */
export const kindHref = (code: string) => (code === "person" ? "/admin/people" : consoleRoutes.list(code));

export type Category = { id: string; title: string; blurb: string; kinds: KindSpec[] };

/** The API's kinds in their groups, in the order above; kinds the list does not name go to "Other". */
export function categorise(kinds: KindSpec[]): Category[] {
  const byCode = new Map(kinds.map((k) => [k.kind, k]));
  const groups: Category[] = CATEGORIES.map((c) => ({ ...c, kinds: c.kinds.flatMap((code) => byCode.get(code) ?? []) })).filter((c) => c.kinds.length);
  const listed = new Set(CATEGORIES.flatMap((c) => c.kinds));
  const other = kinds.filter((k) => !listed.has(k.kind));
  if (other.length) groups.push({ id: "other", title: "Other", blurb: "Kinds the API offers that have no group yet.", kinds: other });
  return groups;
}

/** The group a kind sits in, for breadcrumbs. */
export const categoryOf = (code: string) => CATEGORIES.find((c) => c.kinds.includes(code));

/** A kind's label from GET /kinds, or the code when the kind is unknown. */
export const kindLabel = (kinds: KindSpec[] | undefined, code: string) => kinds?.find((k) => k.kind === code)?.label ?? codeLabel(code);

/** "Fund statement (allocated, sanctioned, released, spent)" → name "Fund statement", note "allocated, …, spent". */
export function splitLabel(label: string): { name: string; note: string | null } {
  const m = /^(.*?)\s*\((.+)\)$/.exec(label);
  return m ? { name: m[1], note: m[2] } : { name: label, note: null };
}

/** "work_started" → "Work started" (codes come from the API's lists; the label is only for reading). */
export const codeLabel = (code: string) => {
  if (CODE_LABELS[code]) return CODE_LABELS[code];
  const text = code.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Field key → label, for messages that name fields by key. */
export const fieldLabels = (fields: FieldSpec[]) => Object.fromEntries(fields.map((f) => [f.key, f.label]));
