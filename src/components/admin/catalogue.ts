import type { FieldSpec, KindSpec } from "@/lib/staff/client";

/**
 * The console's grouping of the API's record kinds (API reference Appendix B, in its order). Labels, fields and
 * whether a kind can be added always come from GET /kinds; this only says which group a kind sits in. A kind the API
 * adds later and that is not listed here shows under "Other", so nothing is hidden.
 */
export const CATEGORIES: { id: string; title: string; blurb: string; kinds: string[] }[] = [
  { id: "people", title: "People and offices", blurb: "Who holds or held a post, and their profile links.", kinds: ["person", "person_link", "office_term", "post", "legislature_term"] },
  { id: "elections", title: "Elections", blurb: "Elections, the seat contests in them and the candidates.", kinds: ["election", "contest", "candidacy"] },
  { id: "parties", title: "Parties and fronts", blurb: "Parties, alliances, which party is in which front, and party roles.", kinds: ["party", "front", "front_membership", "party_position"] },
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
  const text = code.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** What a field takes, in words (§29 value types). */
export function typeLabel(field: FieldSpec, kinds?: KindSpec[]): string {
  switch (field.type) {
    case "text":
      return field.language === "ml" ? "Text in Malayalam" : "Text";
    case "plain":
      return "Text (a number or code as written)";
    case "date":
      return "Date";
    case "year":
      return "Year";
    case "whole":
      return "Whole number";
    case "number":
      return "Number";
    case "paise":
      return "Amount (in paise)";
    case "bool":
      return "Yes or no";
    case "code":
      return "Choice from a list";
    case "ref":
      return `Link to ${(field.targets ?? []).map((t) => kindLabel(kinds, t)).join(" or ") || "a record"}`;
    default:
      return field.type;
  }
}

/** Field key → label, for messages that name fields by key. */
export const fieldLabels = (fields: FieldSpec[]) => Object.fromEntries(fields.map((f) => [f.key, f.label]));
