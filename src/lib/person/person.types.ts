import type { PartyRef } from "@/data/parties";
import type { PlaceDistrict } from "@/data/places";
import type { FundAmount } from "@/lib/api/fund-amounts";
import type { LangMap, LocalBodyType, PromiseStatus, WorkStatus } from "@/lib/api/types";
import type { Localized } from "@/lib/i18n";
import type { LocalHead, Office } from "@/lib/routes";

/** `partyAwaiting`: the party awaits a check (the "?" mark). */
export type PersonLink = { name: LangMap; slug: string | null; photo: string | null; party: PartyRef | null; partyAwaiting?: boolean };

/** One office a person holds now, as the header and the Position tab list it. Every value is that office's own. */
export type CurrentOffice = {
  /** The API's office level: mla, chief_minister, minister, … */
  level: string;
  /** "Chief Minister" */
  role: LangMap;
  /** "Keralam"; a ward without a name is "Ward 12". */
  place: LangMap;
  /** The day it started (ISO), when known. */
  start: string | null;
  /** Its years; `end` is null unless the API sends one. */
  term: { start: string; end: string | null } | null;
  /** A Chief Minister's or Minister's departments; null for a seat, which has none of its own. */
  portfolio: LangMap | null;
  /** The official records behind it: the card links to /source/{id}. */
  sources: { id: string; title: LangMap | null }[];
  /** Which of `sources` is behind `start`; null when the API names none. */
  startSourceId?: string | null;
  /** Values no second person has checked yet (the "?" mark). */
  awaiting?: { start: boolean; portfolio: boolean };
};

/**
 * Everything the person overview (Figma 13, 14, 15) shows, in both languages; a missing value stays null and is not
 * drawn. For a local body head or ward member, `seat` is their local body.
 */
export type PersonOverview = {
  /** The API ID (pap-person:…): the Records pages (promise, declaration) are addressed by it. */
  id: string;
  slug: string;
  /** Which office the page is for: decides the header wording, the ladder and the tabs (a local body head has none). */
  level: Office;
  name: LangMap;
  photo: string | null;
  party: PartyRef | null;
  /** The party's page (/party/[slug]); absent or null when the API names no party or the slug is unknown. */
  partySlug?: string | null;
  seat: { name: LangMap; slug: string | null };
  term: { start: string; end: string | null } | null;
  /** Every office they hold now, the page's own first (an MLA can be the Chief Minister); a local body head's ward is left out. */
  offices: CurrentOffice[];
  lokSabha: { name: LangMap } | null;
  mp: PersonLink | null;
  /** Local body offices only: the head of the local body (a ward member's ladder); null on the head's own page. */
  head: (PersonLink & { level: LocalHead }) | null;
  /** Local body offices only: the district the local body lies in. */
  district?: PlaceDistrict | null;
  /** Local body offices only: the kind of local body (gp, mty, mcorp). */
  localBodyType: LocalBodyType | null;
  /** Local body offices only: the MLA of the one assembly seat the local body lies in; null when it spans several. */
  mla: (PersonLink & { seat: { name: LangMap; slug: string | null } }) | null;
  /** Local body head only: the wards of their local body (the ladder's "76 councillors"). */
  wardCount: number | null;
  /** Local body offices only: the ward they were elected from (a head is a councillor first), when known. */
  ward: number | null;
  /** That ward's page (/ward/[wardSlug]). */
  wardSlug: string | null;
  localBodyCount: number | null;
  /** Local bodies in the seat by kind (gp, mty, mcorp). */
  localBodyCounts: Partial<Record<LocalBodyType, number>>;
  /** MLA only: false while the seat's local bodies are not loaded; the ladder then says so instead of "0 local bodies". */
  localBodiesAdded: boolean;
  /** MP only: assembly seats inside the Lok Sabha seat; null for an MLA or when unknown. */
  assemblyCount: number | null;
  /** MP only: those seats with an MLA on record (the ladder's "7 MLAs"); null for an MLA. */
  mlaCount: number | null;
  /** false while the API says the affidavit is "not_added_yet". */
  declarationAdded: boolean;
  /** false while the API says promises are "not_added_yet"; the Manifesto tab then says so. */
  promisesAdded: boolean;
  /** Promises recorded for the seat (the Manifesto tab count); null until added. */
  promiseCount: number | null;
  /** Distinct source records behind the facts shown (the Sources tab count). */
  sourceCount: number;
  /** Their own works (the Projects tab count); null when there are none, or when they did not load. */
  projectCount: number | null;
  /** Values no second person has checked yet: each shows the "?" mark. Absent: all checked. */
  awaiting?: { name: boolean; party: boolean; term: boolean };
};

/** A number of votes on record (never 0); `awaiting`: it awaits a check (the "?" mark). */
export type ElectionCount = { count: number; awaiting: boolean };

/** One election a person stood in, as the Elections section shows it (#131). */
export type PersonElection = {
  /** The contest's API ID. */
  id: string;
  year: number;
  /** Without the year when it ends with it: the card shows the year itself. */
  name: Localized;
  seat: Localized;
  party: Localized | null;
  /** The party awaits a check (the "?" mark). */
  partyAwaiting: boolean;
  /** Only a recorded win: false also stands for "no result on record", so it never means "lost". */
  won: boolean;
  /** The winner's margin from GET /contests; null when it is not on record or did not load. */
  marginVotes: number | null;
  /** Every vote polled for the seat, from GET /contests: the scale of the bars. */
  polled: ElectionCount | null;
  /** The person's own votes. */
  votes: ElectionCount | null;
  /** The seat's result, with the sources of the votes. */
  href: string;
};

/** One manifesto promise as the Manifesto tab (Figma 13b) shows it. */
export type PersonPromise = {
  id: string;
  title: LangMap;
  /** Shown in caps on the row (WATER, ROADS); null when the API gives none. */
  category: LangMap | null;
  status: PromiseStatus;
  /** The official document behind the status; null shows "No official record yet". */
  evidence: LangMap | null;
  /** Election year the promise was made for (the term chips); null when unknown. */
  year: number | null;
  /** The name of the front or party whose manifesto this promise is from ("UDF", "INC"); null for the person's own manifesto. */
  front?: LangMap | null;
  /** The promise text awaits a check (the "?" mark). */
  titleAwaiting?: boolean;
};

/** One of the person's own works as the Projects tab (Figma 13c) shows it. */
export type PersonProject = {
  id: string;
  title: LangMap | null;
  status: WorkStatus;
  /** The fund it is paid from; `group` keys the fund chips (MLA fund, MP fund, State budget, CSR). */
  fund: { group: string | null; name: LangMap } | null;
  sanctionedPaise: number | null;
  /** The title awaits a check (the "?" mark). */
  titleAwaiting?: boolean;
};

/** One fund's money for one financial year in the MLA's seat, as the Funds tab (Figma 13d) shows it. */
export type PersonFund = {
  id: string;
  /** Start year of the financial year: 2026 is 2026-27. */
  year: number;
  fund: { id: string; group: string | null; name: LangMap };
  allocatedPaise: number | null;
  sanctionedPaise: number | null;
  releasedPaise: number | null;
  /** The statement's date; a fund keeps every statement (history), so one fund and year can have several. */
  asOf?: string | null;
  /** False on a statement a newer one replaced (API `is_latest`, per fund, year and place). */
  isLatest?: boolean;
  /** All four amounts with their sources, for the table (#135). */
  amounts: FundAmount[];
};

/** `funds` is null while the API says funds are not added yet; `missing` is why an amount is (coverage register). */
export type PersonFunds = { funds: PersonFund[] | null; missing: Localized | null };

/** One official record behind a person's facts, as the Sources tab (Figma 13e) shows it. */
export type PersonSource = {
  /** The record's hash12; the card opens /source/{id}. */
  id: string;
  type: string;
  title: LangMap | null;
  issuedBy: LangMap | null;
  officialReference: string | null;
};
