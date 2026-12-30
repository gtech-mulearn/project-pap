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

/** One published value added or changed (GET /changes, docs §23). `field` is the API's own name: "title.ml", "category_code". */
export type ChangeApi = {
  id: string;
  type: string;
  claim_id: string;
  field: string;
  /** null also when the old value was not public. */
  old_value: unknown;
  new_value: unknown;
  reason: LangMap | null;
  changed_at: string;
  /** The source record's 12-character hash. */
  source: string | null;
};

/** A party as embedded in other records. Independents have `id: null` and `independent: true`. */
export type PartyRefApi = { id: string | null; short_name?: LangMap; independent?: boolean };

export type PlaceType = "lok_sabha_constituency" | "assembly_constituency" | "local_body" | "ward" | "state" | "district";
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
  /** v1.2: who holds the place's own office now (MP, MLA, local body head, ward member); null when no one is recorded. */
  head?: PlaceHead | null;
};

/** v1.2 `head` on GET /places items. */
type PlaceHead = {
  person: { id: string; name: LangMap; slug?: string; photo: string | null };
  role: string;
  party: PartyRefApi | null;
};

export type Level = "mp" | "mla" | "local_body_head" | "ward_member";
/** Offices of the state government, with no seat (place: the state): Chief Minister, Minister. */
export type ExecutiveLevel = "chief_minister" | "minister";
/** Level of an office in GET /people/{id}: a seat level, an executive level, or one the site does not know yet. */
type OfficeLevel = Level | ExecutiveLevel | (string & {});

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
  /** v1.2: a local body's or ward's district (null until districts are loaded). Absent on older answers. */
  district?: { id: string; name: LangMap } | null;
  /** v1.2: the latest 5 ward sabha visits in the place's wards. */
  ward_sabha_visits?: Observation[];
  /** v1.2 coverage register: why a section is empty (10.4). */
  coverage?: CoverageEntry[];
};

/** v1.2 coverage register entry (10.4). A dataset without an entry is not listed. */
export type CoverageEntry = {
  dataset: string;
  state: "available" | "partial" | "missing" | "requested" | "not_added_yet" | "later_phase" | (string & {});
  last_checked_at: string | null;
  recorded_for: string | null;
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
  /** v1.2: the committee code of a standing committee post (works, finance, …); null for every other office. */
  committee?: string | null;
};

/** An office with a seat level (MP, MLA, local body head, ward member): it has a place page. */
export type SeatOffice = Office & { level: Level };

/** One row of GET /people. */
export type PersonListItem = Office & {
  person: { id: string; name: LangMap; slug?: string; photo?: string | null };
  /** The local body of a ward member's ward. */
  local_body?: { id: string; name: LangMap | null } | null;
};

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
  /** v1.2: every affidavit, newest first. */
  affidavits: DeclarationSummary[];
  /**
   * The manifestos the person stood on, and how: their own, their party's, or their front's (`via`). Absent on older
   * answers. A front's manifesto is the front's, never the person's own promises.
   */
  manifestos?: PersonManifestoApi[];
  /** v1.2: the latest affidavit as a summary card, or null until one is loaded. Absent on older answers. */
  declaration?: DeclarationSummary | null;
  /** v1.2: public profile pages (http/https only). */
  links?: { kind: string; url: Fact<string> }[];
  /** v1.2: every document behind the page, newest first (the Sources tab). */
  sources?: SourceCard[];
  coverage: Partial<Record<"affidavits" | "promises" | "works", Coverage>>;
  check: PlaceDetail["check"];
  updated_at: string;
};

/** Promise statuses GET /promises accepts (its `status` filter error lists them). */
export type PromiseStatus = "completed" | "in_progress" | "no_record" | "stalled" | "modified" | "dropped";

/** v1.2 promise progress (8.2): null when the promise has no target. */
type Progress = { documented_quantity: number | null; target_quantity: number; unit: string | null; share: number | null };

/** One row of GET /promises (?place=, ?person=, ?manifesto=), as v1.2 documents it (8.2). */
export type PromiseApi = {
  id: string;
  number: number | null;
  text: Fact<LangMap> | null;
  status: PromiseStatus | (string & {});
  topic: { code: string | null; label: LangMap | null } | null;
  issuer: { id: string | null; name: LangMap | null } | null;
  manifesto_id: string | null;
  evidence_count: number;
  progress?: Progress | null;
  target_quantity?: number | null;
  target_unit?: string | null;
};

/** "available" when data is loaded; "not_added_yet" when none is. Not the same as "nothing exists". */
type Coverage = "available" | "not_added_yet" | (string & {});

/** GET /map/pins/{pin} (docs §39). `message` says why there is no ward. */
export type PinWards = {
  pin: string;
  message: LangMap | null;
  wards: { id: string; name: LangMap | null; number: number }[];
};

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
  /** People: portrait link, or null. */
  photo?: string | null;
  /** People: the offices they hold now (empty or null when none; past offices are not listed). */
  roles?: SearchRole[] | null;
};

/** One current office on a person search hit. A ward's `name` is null: it is named by `number`. */
export type SearchRole = {
  level: OfficeLevel;
  role: string;
  place: PlaceRef & { type: PlaceType };
  party: PartyRefApi | null;
  portfolio: LangMap | null;
  start_on: string | null;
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
  /** First year of the financial year of sanction (2024 = 2024-25), or null. */
  financial_year_start?: number | null;
  is_multi_seat: boolean;
  /** Who proposed it (a person), or null. */
  proposed_by?: { id: string; name: LangMap } | null;
};

/** GET /works/departments item: an office that carries out works, and how many. */
export type WorkDepartment = { id: string; name: LangMap; works: number };

/** GET /works/{id}: the v1.2 fields beside the row's (9.1). Absent on older answers. */
export type WorkDetail = Work & {
  promises?: { id: string; text: Fact<LangMap> | null; status: string; manifesto_id: string | null; issuer: { id: string | null; name: LangMap | null } }[];
  site_checks?: Observation[];
  location_description?: Fact<LangMap> | null;
  sources?: SourceCard[];
  /** API reference §18: the places the work is in (a seat, local body or ward). */
  places?: { id: string; name: LangMap | null; type: string }[];
  /** True when the official record names no place; null while the work has one or nobody has checked. */
  place_not_stated?: Fact<boolean> | null;
  /** The implementing office, as written. */
  carried_out_by?: LangMap | null;
  /** Every money event (sanction, release, spend, completion), oldest first. */
  paper_trail?: {
    type: string;
    stage: string | null;
    on: string | null;
    order_reference: string | null;
    amount_paise: Fact<number> | null;
    source: string | null;
    source_card: SourceCard | null;
  }[];
};

/** GET /promises/{id} (8.3). */
export type PromiseRecordApi = PromiseApi & {
  evidence: { work_id: string; title: LangMap | null; status_code: string }[];
  timeline?: {
    id: string;
    kind: string | null;
    event_on: Fact<string> | null;
    documented_quantity: Fact<number> | null;
    work: { id: string; title: LangMap | null; status_code: string } | null;
    source: SourceCard | null;
  }[];
  government_statements?: {
    id: string;
    issued_by: Fact<LangMap> | null;
    statement: Fact<LangMap> | null;
    issued_on: Fact<string> | null;
    source: SourceCard | null;
  }[];
  places?: { id: string; name: LangMap; type?: string }[];
  manifesto?: { id: string; title: LangMap | null; issuer: { id: string | null; name: LangMap | null } } | null;
  manifesto_page?: number | null;
  department?: { id: string | null; name: LangMap } | null;
  due_on?: Fact<string> | null;
};

/** GET /funds?place=. */
export type Funds = {
  coverage: { funds: Coverage };
  place: PlaceRef;
  positions: {
    id: string;
    financial_year_start: number;
    /** The date of the statement this row was read from; a fund keeps every statement (history). */
    as_of: string | null;
    /** True on the newest statement of its fund and year: the one to count. */
    is_latest: boolean;
    fund: { id: string; group: string | null; name: LangMap };
    allocated_paise: Fact<number> | null;
    sanctioned_paise: Fact<number> | null;
    released_paise: Fact<number> | null;
    spent_paise: Fact<number> | null;
  }[];
};

/** GET /loans?place=. `debt` is null when no loans are loaded; its total is null when no loan states a balance. */
export type Loans = {
  debt: { outstanding_paise: number | null; loan_count: number; balance_as_of: string | null } | null;
  loans: { id: string; outstanding_paise: Fact<number> | null; borrowed_paise: Fact<number> | null }[];
};

/** GET /overview?place=. */
export type Overview = {
  coverage: Partial<Record<"funds" | "promises" | "works", Coverage>>;
  people_in_office: number;
  representation: Partial<Record<Level, { party: PartyRefApi; seat_count: number }[]>>;
  works_by_status: Partial<Record<WorkStatus, number>>;
};

// ---- Contests (docs §15)

export type ContestTotals = Record<
  "electors" | "votes_polled" | "valid_votes" | "rejected_votes" | "nota_votes" | "tendered_votes",
  Fact<number> | null
>;

/** One row of GET /contests: one seat in one election. The margin is null when no winner or not every vote is recorded. */
export type ContestListItem = ContestTotals & {
  id: string;
  election: { id: string; name: LangMap | null; year: number; count_on: string | null };
  seat: PlaceRef;
  /** The candidates' votes added up, without NOTA. */
  valid_votes_calculated: number | null;
  turnout_pct: number | null;
  margin_votes: number | null;
  margin_pct_points: number | null;
};

/** GET /contests/{id}: every candidate, in result order. */
export type ContestDetail = ContestListItem & {
  candidates: {
    candidacy_id: string;
    person: { id: string; name: LangMap };
    party: Fact<PartyRefApi> | null;
    votes: Fact<number> | null;
    vote_share_pct: number | null;
    position: number | null;
    /** A sourced `true` for the recorded winner, a bare `false` for the others, null when no result is recorded (#74). */
    declared_winner: Fact<true> | { value: false } | null;
  }[];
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

/** A past election as the API adapters take it: key, year and the people filters. */
type PastElection = { key: ElectionKey; year: number; query: PeopleQuery };

/** The election chosen in the 03 filter, as the adapters take it (lib/api/elections.ts electionView). */
export type ElectionView =
  | { kind: "now" }
  | ({ kind: "assembly" } & PastElection)
  | ({ kind: "lok_sabha" } & PastElection);

// ---- v1.2 records (docs "Dev API release v1.2", section 12)

/** A document as a card (2.2): wherever a page lists its documents. Restricted sources never appear. */
export type SourceCard = {
  id: string;
  type: string;
  title: LangMap | null;
  issued_by: LangMap | null;
  official_reference: string | null;
  document_on: string | null;
  source_url: string | null;
};

/** GET /affidavits?person= item and `declaration` on GET /people/{id} (4.1). Money in paise. */
export type DeclarationSummary = {
  id: string;
  election: { id: string; name: LangMap; year: number } | null;
  seat: { id: string; name: LangMap; number: number | null; type: string } | null;
  filed_on: Fact<string> | null;
  age: Fact<number> | null;
  occupation: Fact<LangMap> | null;
  highest_education: Fact<string> | null;
  totals: { movable_paise: number | null; immovable_paise: number | null; assets_paise: number | null; liabilities_paise: number | null };
  declared_case_count: Fact<number> | null;
  declared_conviction_count: Fact<number> | null;
};

/** GET /affidavits/{id} (4.2): everything as declared in the affidavit. */
export type Declaration = DeclarationSummary & {
  person: { id: string; name: LangMap; slug?: string; photo: string | null } | null;
  party: Fact<PartyRefApi> | null;
  name_in_affidavit: Fact<string> | null;
  education: { id: string; qualification: Fact<LangMap> | null; institution: Fact<LangMap> | null; year: Fact<string> | null }[];
  assets: {
    id: string;
    kind: "movable" | "immovable" | null;
    type: string | null;
    owner: string | null;
    amount_paise: Fact<number> | null;
    description: Fact<LangMap> | null;
    is_subtotal: boolean;
  }[];
  liabilities: { id: string; type: string | null; owner: string | null; amount_paise: Fact<number> | null; description: Fact<LangMap> | null }[];
  cases: {
    id: string;
    case_number: Fact<string> | null;
    court: Fact<LangMap> | null;
    sections: Fact<string> | null;
    declared_status: Fact<string> | null;
    convicted: Fact<boolean> | null;
    court_check: { status: Fact<string> | null; checked_on: string | null; next_hearing_on: string | null; judgment_on: string | null } | null;
  }[];
  source: SourceCard | null;
};

/** GET /manifestos item (5.1). Issuers come alphabetical from the API; keep that order. */
export type ManifestoApi = {
  id: string;
  title: Fact<LangMap> | null;
  issuer: { id: string | null; name: LangMap | null; kind: "party" | "front" | "person" | null };
  election: { id: string; name: LangMap; year: number } | null;
  scope: PlaceRef | null;
  issued_on: Fact<string> | null;
  page_count: Fact<number> | null;
  promise_count: number;
  /** Statuses with no promise are left out: a missing key is 0. */
  status_counts: Partial<Record<string, number>>;
  source: SourceCard | null;
};

/** GET /manifestos/{id}: the list row, and how many of its promises each topic has. */
export type ManifestoDetailApi = ManifestoApi & { topics: { code: string; count: number; label: LangMap | null }[] };

/** A manifesto on GET /people/{id}: the manifesto, and how the person stood on it. */
export type PersonManifestoApi = ManifestoApi & {
  via: "own" | "party" | "front";
  through_party: { id: string; name: LangMap | null; short_name: LangMap | null } | null;
  through_front: { id: string; name: LangMap | null; short_name?: LangMap | null } | null;
};

/** A party or front as a party page links it (no slug: look it up in GET /parties). */
type PartyLinkApi = { id: string; short_name: LangMap | null; name: LangMap | null };

/** GET /parties item (§14): alphabetical by short name, never ranked. */
export type PartyListItem = {
  id: string;
  kind: "party" | "front";
  slug: string;
  name: LangMap;
  short_name: LangMap;
  seats: Partial<Record<Level, number>>;
};

/** One dated party-in-front link: `front` on a party's page, `party` on a front's. */
type PartyMembershipApi = {
  membership_id: string;
  party?: PartyLinkApi | null;
  front?: PartyLinkApi | null;
  from_on: Fact<string | null> | null;
  to_on: Fact<string | null> | null;
  is_current: boolean;
};

/** GET /parties/{id}. `fronts` is null for a front, `members` null for a party. A front's seats count its parties today. */
export type PartyDetail = {
  id: string;
  slug: string;
  kind: "party" | "front";
  name: Fact<LangMap> | null;
  short_name: Fact<LangMap> | null;
  seats: Partial<Record<Level, number>>;
  fronts: PartyMembershipApi[] | null;
  members: PartyMembershipApi[] | null;
  /** Published manifestos it issued, newest election first. */
  manifestos: ManifestoApi[];
  /** Its current MPs, MLAs and local body heads. */
  representatives: PersonListItem[];
};

/** GET /observations item (6.1): what the team saw. Shown beside the official record, never instead of it. */
export type Observation = {
  id: string;
  kind: "work_site_check" | "ward_sabha_visit";
  source_kind: "our_observation";
  observed_on: Fact<string> | null;
  how_known: Fact<string> | null;
  observation: Fact<LangMap> | null;
  stage_seen: Fact<string> | null;
  work_done_pct: Fact<number> | null;
  work: { id: string; title: LangMap | null } | null;
  ward: { id: string; name: LangMap | null } | null;
  sources: SourceCard[];
};

/** The levels of the public map that hold several places: Assembly seats, local bodies, wards. */
export type MapLevel = "ac" | "local_body" | "ward";

/** GET /map/config (§39): what the public map shows now. Only `enabled: false` matters while it is switched off. */
export type MapConfig =
  | { enabled: false }
  | {
      enabled: true;
      /** Changes when a shape or a setting changes: every shape is then read again. */
      map_version: string;
      levels: MapLevel[];
      /** Shown when a shape is provisional. */
      notice: LangMap;
    };

/** A place on the map. `number` is the seat's or the ward's; `slug` is the API's own (see slugs.ts). */
export type MapPlace = {
  id: string;
  type: PlaceType;
  slug: string;
  name: LangMap | null;
  number: number | null;
  local_body_type: LocalBodyType | null;
};

/** GET /map/shapes (§39): the shapes of one level inside a place, a GeoJSON FeatureCollection. */
export type MapShapes = {
  type: "FeatureCollection";
  map_version: string;
  features: {
    type: "Feature";
    id: string;
    /** West, south, east, north. */
    bbox: [number, number, number, number];
    geometry: { type: "MultiPolygon"; coordinates: number[][][][] };
    properties: MapPlace & { provisional: boolean; assembly_seats: { id: string; name: LangMap | null }[] };
  }[];
  /** Places of this level without a shape: listed, not drawn. */
  missing: MapPlace[];
  /** To be credited under the map. */
  sources: { source: string; title: LangMap | null; publisher: LangMap | null; url: string | null }[];
};
