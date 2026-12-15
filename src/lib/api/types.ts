import type { ElectionKey } from "@/lib/elections";

/**
 * Response shapes of the PAP public API v1 (docs: pap-v1.md). Only the fields the site reads are typed;
 * the API may send more. Every field the docs show as possibly null is typed as nullable.
 */

/** Text in several languages: `{ en: "Kalamassery", ml: "കളമശ്ശേരി" }`. Either key may be missing. */
export type LangMap = Partial<Record<string, string>>;

/** A value that comes from a source document (docs §3). */
export type Fact<T> = {
  value: T;
  claim_id: string;
  /** false is the "?" (one person extracted it). */
  verified: boolean;
  /** Seen on the live server, not in the docs: who checked a verified value. */
  verified_by?: string | null;
  /** Short (12 character) ID of the source record: /api/v1/records/{source}. */
  source: string;
  source_url: string | null;
};

/** The eight-key envelope every answer has (docs §2). */
export type Envelope<T> = {
  schema_version: string;
  as_of: string;
  status: number;
  has_error: boolean;
  data: T | null;
  error: { code: string; message: string; details: unknown } | null;
  meta: { lang: string; total?: number; limit?: number; offset?: number; [key: string]: unknown };
  links: { self: string; next?: string; prev?: string };
};

/** A party as embedded in other records. Independents have `id: null` and `independent: true`. */
export type PartyRefApi = { id: string | null; short_name?: LangMap; independent?: boolean };

export type PlaceType = "lok_sabha_constituency" | "assembly_constituency" | "local_body" | "ward" | "state";
/** Local body kinds seen on the server: grama panchayat, municipality, municipal corporation. */
export type LocalBodyType = "gp" | "mty" | "mcorp" | (string & {});

/** A place reference embedded in another record. */
export type PlaceRef = { id: string; name: LangMap | null; number: number | null; slug?: string; type?: string };

/** One row of GET /places. */
export type PlaceListItem = {
  id: string;
  slug: string;
  type: PlaceType;
  name: Fact<LangMap> | null;
  number: number | null;
  seat_type: "ac" | "pc" | null;
  local_body_type: LocalBodyType | null;
  local_body: { id: string; name: LangMap | null } | null;
  local_body_count: number;
  ward_count: number;
  delimitation_year: number | null;
};

export type Level = "mp" | "mla" | "local_body_head" | "ward_member";
/** Offices of the state government, with no seat (place: the state): Chief Minister, Minister. */
export type ExecutiveLevel = "chief_minister" | "minister";
/** Level of an office in GET /people/{id}: a seat level, an executive level, or one the site does not know yet. */
export type OfficeLevel = Level | ExecutiveLevel | (string & {});

/** One person in office (GET /places/{id}/representatives, also inside place detail). */
export type Representative = {
  for_place: PlaceRef & { type: PlaceType };
  level: Level;
  /** Office name: mp, mla, chairperson, mayor, president, councillor, member, … */
  role: string;
  person: { id: string; name: LangMap; slug?: string; photo?: string | null };
  party: Fact<PartyRefApi> | null;
  portfolio: Fact<LangMap> | null;
  start_on: Fact<string> | null;
  term: string | null;
  /** true for the person's term in office now (people filters; absent on older cached answers). */
  is_current?: boolean;
  /** End date when known (always null on dev for now). */
  end_on?: Fact<string> | null;
};

/** GET /places/{id}. */
export type PlaceDetail = Omit<PlaceListItem, "local_body_count" | "ward_count"> & {
  local_body: { id: string; name: LangMap | null; slug?: string } | null;
  assembly_seats: PlaceRef[];
  lok_sabha_seat: PlaceRef | null;
  representatives: Representative[];
  summary: {
    local_body_count: number;
    local_body_counts: Partial<Record<LocalBodyType, number>>;
    ward_count: number;
    people_in_office: number;
    work_count: number;
    completed_work_count: number;
    promise_count: number;
    moving_promise_count: number;
    debt: unknown;
    money: { sanctioned_paise: number | null; released_paise: number | null; spent_paise: number | null };
  };
  check: { verified_fact_count: number; unverified_fact_count: number; checker_count: number; last_checked_at: string | null };
  updated_at: string;
};

/** One row of GET /places/{id}/wards. `member` and `party` may be missing. */
export type WardRow = {
  id: string;
  number: number;
  member: { id: string; name: LangMap } | null;
  party: PartyRefApi | null;
};

/** GET /places/{id}/composition. */
export type Composition = {
  term: string | null;
  seat_total: number;
  majority_needed: number;
  parties: { party: PartyRefApi; seat_count: number }[];
};

/** One office of a person (GET /people, and `offices` in GET /people/{id}). */
export type Office = {
  level: OfficeLevel;
  role: string;
  place: PlaceRef & { type: PlaceType };
  party: Fact<PartyRefApi> | null;
  portfolio: Fact<LangMap> | null;
  start_on: Fact<string> | null;
  end_on: string | null;
  is_current: boolean;
  term: string | null;
};

/** An office with a seat level (MP, MLA, local body head, ward member): it has a place page. */
export type SeatOffice = Office & { level: Level };

/** One row of GET /people. */
export type PersonListItem = Office & { person: { id: string; name: LangMap; slug?: string; photo?: string | null } };

/** GET /people/{id}. Names here are facts per language. */
export type PersonDetail = {
  id: string;
  slug: string;
  name: Partial<Record<string, Fact<string>>>;
  /** Portrait link, or null (docs §8 "Portrait": not a fact; absent on older cached answers). */
  photo?: string | null;
  gender: Fact<string> | null;
  offices: Office[];
  elections: {
    contest_id: string;
    declared_winner: boolean | null;
    election: { id: string; name: LangMap; year: number };
    party: Fact<PartyRefApi> | null;
    position: number | null;
    seat: PlaceRef;
    vote_share_pct: number | null;
    votes: Fact<number> | null;
  }[];
  affidavits: unknown[];
  coverage: Partial<Record<"affidavits" | "promises" | "works", Coverage>>;
  check: PlaceDetail["check"];
  updated_at: string;
};

/** Promise statuses GET /promises accepts (its `status` filter error lists them). */
export type PromiseStatus = "completed" | "in_progress" | "no_record" | "stalled" | "modified" | "dropped";

/**
 * One row of GET /promises?place=.
 * shortcut: the server has no promises yet and publishes no schema, so only status is confirmed; the other fields
 * follow the Figma 13b row (title, category, evidence, election). Check them against the first real answer.
 */
export type PromiseApi = {
  id: string;
  slug?: string | null;
  title: Fact<LangMap> | LangMap;
  category?: LangMap | null;
  status: PromiseStatus;
  person?: { id: string } | null;
  election?: { id: string; year: number } | null;
  evidence?: { title: LangMap | null } | null;
};

/** "available" when data is loaded; "not_added_yet" when none is. Not the same as "nothing exists". */
export type Coverage = "available" | "not_added_yet" | (string & {});

/** GET /search. */
export type SearchHit = {
  id: string;
  type: "place" | "person" | "promise" | "work" | "party" | "election" | "source";
  subtype: string | null;
  name: LangMap;
  slug: string | null;
  score: number;
  /** Real link of a source; null for other kinds. */
  url: string | null;
};

/** GET /records/{hash12}. */
export type SourceRecordApi = {
  id: string;
  hash12: string;
  type: string;
  title: LangMap | null;
  issued_by: LangMap | null;
  official_reference: string | null;
  document_on: string | null;
  collected_at: string | null;
  source_url: string | null;
  original_url: string | null;
  is_archived: boolean;
  used_by: { id: string; type: string; kind: string | null; name: LangMap | null; field_count: number }[];
};

export type WorkStatus = "dropped" | "completed" | "stalled" | "modified" | "in_progress" | "no_record";

/** One row of GET /works. */
export type Work = {
  id: string;
  title: Fact<LangMap> | null;
  status: WorkStatus;
  category: string | null;
  fund: { id: string; group: string | null; name: LangMap } | null;
  sanctioned_paise: number | null;
  released_paise: number | null;
  spent_paise: number | null;
  is_multi_seat: boolean;
};

/**
 * One promise (GET /promises?person=, GET /promises/{id}). shortcut: no promise is loaded on the server yet, so only
 * these fields are read and their shape follows /works (title fact, status, category); check it once promises exist.
 */
export type PromiseRecordApi = {
  id: string;
  title: Fact<LangMap> | null;
  status: string;
  category: string | null;
  /** Whose promise it is (as on GET /promises?place= rows). */
  person?: { id: string } | null;
};

/** GET /funds?place=. */
export type Funds = {
  coverage: { funds: Coverage };
  place: PlaceRef;
  positions: {
    id: string;
    financial_year_start: number;
    fund: { id: string; group: string | null; name: LangMap };
    allocated_paise: Fact<number> | null;
    sanctioned_paise: Fact<number> | null;
    released_paise: Fact<number> | null;
    spent_paise: Fact<number> | null;
  }[];
};

/** GET /loans?place=. `debt` is null when no loans are loaded. */
export type Loans = {
  debt: { outstanding_paise: number; loan_count: number; balance_as_of: string | null } | null;
  loans: { id: string; outstanding_paise: Fact<number> | null; borrowed_paise: Fact<number> | null }[];
};

/** GET /overview?place=. */
export type Overview = {
  coverage: Partial<Record<"funds" | "promises" | "works", Coverage>>;
  people_in_office: number;
  representation: Partial<Record<Level, { party: PartyRefApi; seat_count: number }[]>>;
  works_by_status: Partial<Record<WorkStatus, number>>;
};

// ---- People filters (docs "People filters")

/** API filter `election_type` on /people and /places/{id}/representatives (not the /elections `type` code). */
export type PeopleElectionFilter = "assembly" | "lok_sabha" | "local_body";

/**
 * People filters for one election's term: `tenure` "2019-2024". Tenure also matches terms that only overlap by a
 * year, so rows are kept only when their `term` equals `term` here (the election year).
 */
/**
 * People filters for one election's term (lib/api/elections.ts): `tenure` "2019-2024", `term` "2019". Only the two
 * election kinds of the filter (no local body elections are loaded yet).
 */
export type PeopleQuery = { electionType: PastElectionKind; tenure: string; term: string };

/** The kind of a past election in the 03 filter: Assembly or Lok Sabha (copy names are keyed by it). */
export type PastElectionKind = Exclude<PeopleElectionFilter, "local_body">;

/** A past election as the API adapters take it: key, year, term range ("2019–2024") and the people filters. */
type PastElection = { key: ElectionKey; year: number; range: string; query: PeopleQuery };

/** The election chosen in the 03 filter, as the adapters take it (lib/api/elections.ts electionView). */
export type ElectionView =
  | { kind: "now" }
  | ({ kind: "assembly" } & PastElection)
  | ({ kind: "lok_sabha" } & PastElection);
