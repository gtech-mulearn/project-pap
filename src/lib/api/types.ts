import { z } from "zod";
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

export type PlaceType = "lok_sabha_constituency" | "assembly_constituency" | "local_body" | "ward" | "state" | "district";

/** Local body kinds seen on the server: grama panchayat, municipality, municipal corporation. */
export type LocalBodyType = "gp" | "mty" | "mcorp" | (string & {});

export type Level = "mp" | "mla" | "local_body_head" | "ward_member";

/** Offices of the state government, with no seat (place: the state): Chief Minister, Minister. */
export type ExecutiveLevel = "chief_minister" | "minister";

/** Level of an office in GET /people/{id}: a seat level, an executive level, or one the site does not know yet. */
type OfficeLevel = Level | ExecutiveLevel | (string & {});

/** Promise statuses GET /promises accepts (its `status` filter error lists them). */
export type PromiseStatus = "completed" | "in_progress" | "no_record" | "stalled" | "modified" | "dropped";

/** "available" when data is loaded; "not_added_yet" when none is. Not the same as "nothing exists". */
type Coverage = "available" | "not_added_yet" | (string & {});

export type WorkStatus = "dropped" | "completed" | "stalled" | "modified" | "in_progress" | "no_record";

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

/** A code of the API. Checked as text only: the API may add codes, and every lookup has a fallback. */
const code = <T extends string>() => z.string() as unknown as z.ZodType<T>;
/** An object by code: its values are checked, its keys may be new. */
const record = <T>(value: z.ZodType) => z.record(z.string(), value) as unknown as z.ZodType<T>;
const langMap = record<LangMap>(z.string().nullable());
const fact = <T>(value: z.ZodType<T>): z.ZodType<Fact<T>> =>
  z.object({ value, claim_id: z.string(), verified: z.boolean(), verified_by: z.string().nullish(), source: z.string(), source_url: z.string().nullable() });

// ---- Records: the schema services.ts compares an answer with, and the type read from it

/** One published value added or changed (GET /changes, docs §23). `field` is the API's own name: "title.ml", "category_code". */
export const changeApi = z.object({
  id: z.string(),
  type: z.string(),
  claim_id: z.string(),
  field: z.string(),
  /** null also when the old value was not public. */
  old_value: z.unknown(),
  new_value: z.unknown(),
  reason: langMap.nullable(),
  changed_at: z.string(),
  /** The source record's 12-character hash. */
  source: z.string().nullable(),
});
export type ChangeApi = z.infer<typeof changeApi>;

/** One fact collected, corrected or checked (GET /contributions). The API names nobody. */
export const contributionApi = z.object({
  id: z.string(),
  action: z.string(),
  field: z.string(),
  on: z.string(),
  record: z.object({ id: z.string(), type: z.string() }),
});
export type ContributionApi = z.infer<typeof contributionApi>;

/** A party as embedded in other records. Independents have `id: null` and `independent: true`. */
const partyRefApi = z.object({
  id: z.string().nullable(),
  short_name: langMap.optional(),
  independent: z.boolean().optional(),
});
export type PartyRefApi = z.infer<typeof partyRefApi>;

/** A place reference embedded in another record. */
const placeRef = z.object({
  id: z.string(),
  name: langMap.nullable(),
  number: z.number().nullable(),
  slug: z.string().optional(),
  type: z.string().optional(),
});
export type PlaceRef = z.infer<typeof placeRef>;

/** v1.2 `head` on GET /places items. */
const placeHead = z.object({
  person: z.object({
    id: z.string(),
    name: langMap,
    slug: z.string().optional(),
    photo: z.string().nullable(),
  }),
  role: z.string(),
  party: partyRefApi.nullable(),
});

/** One row of GET /places. */
export const placeListItem = z.object({
  id: z.string(),
  slug: z.string(),
  type: code<PlaceType>(),
  name: fact(langMap).nullable(),
  number: z.number().nullable(),
  seat_type: code<"ac" | "pc">().nullable(),
  local_body_type: code<LocalBodyType>().nullable(),
  local_body: z.object({
    id: z.string(),
    name: langMap.nullable(),
  }).nullable(),
  local_body_count: z.number(),
  ward_count: z.number(),
  delimitation_year: z.number().nullable(),
  /** v1.2: who holds the place's own office now (MP, MLA, local body head, ward member); null when no one is recorded. */
  head: placeHead.nullish(),
});
export type PlaceListItem = z.infer<typeof placeListItem>;

/** One person in office (GET /places/{id}/representatives, also inside place detail). */
export const representative = z.object({
  for_place: placeRef.extend({
    type: code<PlaceType>(),
  }),
  level: code<Level>(),
  /** Office name: mp, mla, chairperson, mayor, president, councillor, member, … */
  role: z.string(),
  person: z.object({
    id: z.string(),
    name: langMap,
    slug: z.string().optional(),
    /** Two or more people have the slug: link by ID (#228). Absent on older answers. */
    slug_is_shared: z.boolean().optional(),
    photo: z.string().nullish(),
  }),
  party: fact(partyRefApi).nullable(),
  portfolio: fact(langMap).nullable(),
  start_on: fact(z.string()).nullable(),
  term: z.string().nullable(),
  /** true for the person's term in office now (people filters; absent on older cached answers). */
  is_current: z.boolean().optional(),
  /** End date when known (always null on dev for now). */
  end_on: fact(z.string()).nullish(),
});
export type Representative = z.infer<typeof representative>;

// ---- v1.2 records (docs "Dev API release v1.2", section 12)

/** A document as a card (2.2): wherever a page lists its documents. Restricted sources never appear. */
const sourceCard = z.object({
  id: z.string(),
  type: z.string(),
  title: langMap.nullable(),
  issued_by: langMap.nullable(),
  official_reference: z.string().nullable(),
  document_on: z.string().nullable(),
  source_url: z.string().nullable(),
});
export type SourceCard = z.infer<typeof sourceCard>;

/** GET /observations item (6.1): what the team saw. Shown beside the official record, never instead of it. */
export const observation = z.object({
  id: z.string(),
  kind: code<"work_site_check" | "ward_sabha_visit">(),
  source_kind: code<"our_observation">(),
  observed_on: fact(z.string()).nullable(),
  how_known: fact(z.string()).nullable(),
  observation: fact(langMap).nullable(),
  stage_seen: fact(z.string()).nullable(),
  work_done_pct: fact(z.number()).nullable(),
  work: z.object({
    id: z.string(),
    title: langMap.nullable(),
  }).nullable(),
  ward: z.object({
    id: z.string(),
    name: langMap.nullable(),
  }).nullable(),
  sources: z.array(sourceCard),
});
export type Observation = z.infer<typeof observation>;

/** v1.2 coverage register entry (10.4). A dataset without an entry is not listed. */
const coverageEntry = z.object({
  dataset: z.string(),
  state: code<"available" | "partial" | "missing" | "requested" | "not_added_yet" | "later_phase" | (string & {})>(),
  last_checked_at: z.string().nullable(),
  recorded_for: z.string().nullable(),
});
export type CoverageEntry = z.infer<typeof coverageEntry>;

const districtRef = z.object({ id: z.string(), name: langMap, slug: z.string().optional() });

/** GET /places/{id}. */
export const placeDetail = placeListItem.omit({ local_body_count: true, ward_count: true }).extend({
  local_body: z.object({
    id: z.string(),
    name: langMap.nullable(),
    slug: z.string().optional(),
  }).nullable(),
  assembly_seats: z.array(placeRef),
  lok_sabha_seat: placeRef.nullable(),
  representatives: z.array(representative),
  summary: z.object({
    local_body_count: z.number(),
    local_body_counts: record<Partial<Record<LocalBodyType, number>>>(z.number()),
    ward_count: z.number(),
    people_in_office: z.number(),
    work_count: z.number(),
    completed_work_count: z.number(),
    promise_count: z.number(),
    moving_promise_count: z.number(),
    debt: z.unknown(),
    money: z.object({
      sanctioned_paise: z.number().nullable(),
      released_paise: z.number().nullable(),
      spent_paise: z.number().nullable(),
    }),
  }),
  check: z.object({
    verified_fact_count: z.number(),
    unverified_fact_count: z.number(),
    checker_count: z.number(),
    last_checked_at: z.string().nullable(),
  }),
  updated_at: z.string(),
  /** The one district the place lies in; null for a seat that spans several. Absent on older answers. */
  district: districtRef.nullish(),
  /** Every district the place lies in. */
  districts: z.array(districtRef).optional(),
  /** v1.2: the latest 5 ward sabha visits in the place's wards. */
  ward_sabha_visits: z.array(observation).optional(),
  /** v1.2 coverage register: why a section is empty (10.4). */
  coverage: z.array(coverageEntry).optional(),
});
export type PlaceDetail = z.infer<typeof placeDetail>;

/** One row of GET /places/{id}/wards. `member` and `party` may be missing. */
export const wardRow = z.object({
  id: z.string(),
  number: z.number(),
  member: z.object({
    id: z.string(),
    name: langMap,
  }).nullable(),
  party: partyRefApi.nullable(),
});
export type WardRow = z.infer<typeof wardRow>;

/** GET /places/{id}/composition. */
export const composition = z.object({
  term: z.string().nullable(),
  seat_total: z.number(),
  majority_needed: z.number(),
  parties: z.array(z.object({
    party: partyRefApi,
    seat_count: z.number(),
  })),
});

/** One office of a person (GET /people, and `offices` in GET /people/{id}). */
const office = z.object({
  level: code<OfficeLevel>(),
  role: z.string(),
  place: placeRef.extend({
    type: code<PlaceType>(),
  }),
  party: fact(partyRefApi).nullable(),
  portfolio: fact(langMap).nullable(),
  start_on: fact(z.string()).nullable(),
  end_on: z.string().nullable(),
  is_current: z.boolean(),
  term: z.string().nullable(),
  /** v1.2: the committee code of a standing committee post (works, finance, …); null for every other office. */
  committee: z.string().nullish(),
});
export type Office = z.infer<typeof office>;

/** An office with a seat level (MP, MLA, local body head, ward member): it has a place page. */
export type SeatOffice = Office & { level: Level };

/** One row of GET /people. */
export const personListItem = office.extend({
  person: z.object({
    id: z.string(),
    name: langMap,
    slug: z.string().optional(),
    slug_is_shared: z.boolean().optional(),
    photo: z.string().nullish(),
  }),
  /** The local body of a ward member's ward. */
  local_body: z.object({
    id: z.string(),
    name: langMap.nullable(),
  }).nullish(),
});
export type PersonListItem = z.infer<typeof personListItem>;

/** GET /affidavits?person= item and `declaration` on GET /people/{id} (4.1). Money in paise. */
export const declarationSummary = z.object({
  id: z.string(),
  election: z.object({
    id: z.string(),
    name: langMap,
    year: z.number(),
  }).nullable(),
  seat: z.object({
    id: z.string(),
    name: langMap,
    number: z.number().nullable(),
    type: z.string(),
  }).nullable(),
  filed_on: fact(z.string()).nullable(),
  age: fact(z.number()).nullable(),
  occupation: fact(langMap).nullable(),
  highest_education: fact(z.string()).nullable(),
  totals: z.object({
    movable_paise: z.number().nullable(),
    immovable_paise: z.number().nullable(),
    assets_paise: z.number().nullable(),
    liabilities_paise: z.number().nullable(),
  }),
  declared_case_count: fact(z.number()).nullable(),
  declared_conviction_count: fact(z.number()).nullable(),
});

/** GET /manifestos item (5.1). Issuers come alphabetical from the API; keep that order. */
export const manifestoApi = z.object({
  id: z.string(),
  title: fact(langMap).nullable(),
  issuer: z.object({
    id: z.string().nullable(),
    name: langMap.nullable(),
    kind: code<"party" | "front" | "person">().nullable(),
  }),
  election: z.object({
    id: z.string(),
    name: langMap,
    year: z.number(),
  }).nullable(),
  scope: placeRef.nullable(),
  issued_on: fact(z.string()).nullable(),
  page_count: fact(z.number()).nullable(),
  promise_count: z.number(),
  /** Statuses with no promise are left out: a missing key is 0. */
  status_counts: record<Partial<Record<string, number>>>(z.number()),
  source: sourceCard.nullable(),
});
export type ManifestoApi = z.infer<typeof manifestoApi>;

/** A manifesto on GET /people/{id}: the manifesto, and how the person stood on it. */
const personManifestoApi = manifestoApi.extend({
  via: code<"own" | "party" | "front">(),
  through_party: z.object({
    id: z.string(),
    name: langMap.nullable(),
    short_name: langMap.nullable(),
  }).nullable(),
  through_front: z.object({
    id: z.string(),
    name: langMap.nullable(),
    short_name: langMap.nullish(),
  }).nullable(),
});
export type PersonManifestoApi = z.infer<typeof personManifestoApi>;

/** GET /people/{id}. Names here are facts per language. */
export const personDetail = z.object({
  id: z.string(),
  slug: z.string(),
  name: record<Partial<Record<string, Fact<string>>>>(fact(z.string())),
  /** Portrait link, or null (docs §8 "Portrait": not a fact; absent on older cached answers). */
  photo: z.string().nullish(),
  gender: fact(z.string()).nullable(),
  offices: z.array(office),
  elections: z.array(z.object({
    contest_id: z.string(),
    declared_winner: z.boolean().nullable(),
    election: z.object({
      id: z.string(),
      name: langMap,
      year: z.number(),
    }),
    party: fact(partyRefApi).nullable(),
    position: z.number().nullable(),
    seat: placeRef,
    vote_share_pct: z.number().nullable(),
    votes: fact(z.number()).nullable(),
  })),
  /** v1.2: every affidavit, newest first. */
  affidavits: z.array(declarationSummary),
  /**
   * The manifestos the person stood on, and how: their own, their party's, or their front's (`via`). Absent on older
   * answers. A front's manifesto is the front's, never the person's own promises.
   */
  manifestos: z.array(personManifestoApi).optional(),
  /** v1.2: the latest affidavit as a summary card, or null until one is loaded. Absent on older answers. */
  declaration: declarationSummary.nullish(),
  /** v1.2: public profile pages (http/https only). */
  links: z.array(z.object({
    kind: z.string(),
    url: fact(z.string()),
  })).optional(),
  /** v1.2: every document behind the page, newest first (the Sources tab). */
  sources: z.array(sourceCard).optional(),
  coverage: record<Partial<Record<"affidavits" | "promises" | "works", Coverage>>>(code<Coverage>()),
  check: placeDetail.shape.check,
  updated_at: z.string(),
});
export type PersonDetail = z.infer<typeof personDetail>;

/** v1.2 promise progress (8.2): null when the promise has no target. */
const progress = z.object({
  documented_quantity: z.number().nullable(),
  target_quantity: z.number(),
  unit: z.string().nullable(),
  share: z.number().nullable(),
});

/** One row of GET /promises (?place=, ?person=, ?manifesto=), as v1.2 documents it (8.2). */
export const promiseApi = z.object({
  id: z.string(),
  number: z.number().nullable(),
  text: fact(langMap).nullable(),
  status: code<PromiseStatus | (string & {})>(),
  topic: z.object({
    code: z.string().nullable(),
    label: langMap.nullable(),
  }).nullable(),
  issuer: z.object({
    id: z.string().nullable(),
    name: langMap.nullable(),
  }).nullable(),
  manifesto_id: z.string().nullable(),
  evidence_count: z.number(),
  progress: progress.nullish(),
  target_quantity: z.number().nullish(),
  target_unit: z.string().nullish(),
});
export type PromiseApi = z.infer<typeof promiseApi>;

/** GET /map/pins/{pin} (docs §39). `message` says why there is no ward. */
export const pinWards = z.object({
  pin: z.string(),
  message: langMap.nullable(),
  wards: z.array(z.object({
    id: z.string(),
    name: langMap.nullable(),
    number: z.number(),
  })),
});
export type PinWards = z.infer<typeof pinWards>;

/** One current office on a person search hit. A ward's `name` is null: it is named by `number`. */
const searchRole = z.object({
  level: code<OfficeLevel>(),
  role: z.string(),
  place: placeRef.extend({
    type: code<PlaceType>(),
  }),
  party: partyRefApi.nullable(),
  portfolio: langMap.nullable(),
  start_on: z.string().nullable(),
});
export type SearchRole = z.infer<typeof searchRole>;

/** GET /search. */
export const searchHit = z.object({
  id: z.string(),
  type: code<"place" | "person" | "promise" | "work" | "party" | "election" | "source">(),
  subtype: z.string().nullable(),
  name: langMap,
  slug: z.string().nullable(),
  slug_is_shared: z.boolean().optional(),
  score: z.number(),
  /** Real link of a source; null for other kinds. */
  url: z.string().nullable(),
  /** People: portrait link, or null. */
  photo: z.string().nullish(),
  /** People: the offices they hold now (empty or null when none; past offices are not listed). */
  roles: z.array(searchRole).nullish(),
});
export type SearchHit = z.infer<typeof searchHit>;

/** GET /records/{hash12}. */
export const sourceRecordApi = z.object({
  id: z.string(),
  hash12: z.string(),
  type: z.string(),
  title: langMap.nullable(),
  issued_by: langMap.nullable(),
  official_reference: z.string().nullable(),
  document_on: z.string().nullable(),
  collected_at: z.string().nullable(),
  source_url: z.string().nullable(),
  original_url: z.string().nullable(),
  is_archived: z.boolean(),
  used_by: z.array(z.object({
    id: z.string(),
    type: z.string(),
    kind: z.string().nullable(),
    name: langMap.nullable(),
    field_count: z.number(),
  })),
});
export type SourceRecordApi = z.infer<typeof sourceRecordApi>;

/** One row of GET /works. */
export const work = z.object({
  id: z.string(),
  title: fact(langMap).nullable(),
  status: code<WorkStatus>(),
  category: z.string().nullable(),
  fund: z.object({
    id: z.string(),
    group: z.string().nullable(),
    name: langMap,
  }).nullable(),
  sanctioned_paise: z.number().nullable(),
  released_paise: z.number().nullable(),
  spent_paise: z.number().nullable(),
  /** First year of the financial year of sanction (2024 = 2024-25), or null. */
  financial_year_start: z.number().nullish(),
  /** null when nobody has recorded it. */
  is_multi_seat: z.boolean().nullable(),
  /** Who proposed it (a person), or null. */
  proposed_by: z.object({
    id: z.string(),
    name: langMap,
  }).nullish(),
});
export type Work = z.infer<typeof work>;

/** GET /works/departments item: an office that carries out works, and how many. */
export const workDepartment = z.object({
  id: z.string(),
  name: langMap,
  works: z.number(),
});

/** GET /works/{id}: the v1.2 fields beside the row's (9.1). Absent on older answers. */
export const workDetail = work.extend({
  promises: z.array(z.object({
    id: z.string(),
    text: fact(langMap).nullable(),
    status: z.string(),
    manifesto_id: z.string().nullable(),
    issuer: z.object({
      id: z.string().nullable(),
      name: langMap.nullable(),
    }),
  })).optional(),
  site_checks: z.array(observation).optional(),
  location_description: fact(langMap).nullish(),
  sources: z.array(sourceCard).optional(),
  /** API reference §18: the places the work is in (a seat, local body or ward). */
  places: z.array(z.object({
    id: z.string(),
    name: langMap.nullable(),
    type: z.string(),
  })).optional(),
  /** True when the official record names no place; null while the work has one or nobody has checked. */
  place_not_stated: fact(z.boolean()).nullish(),
  /** The implementing office, as written. */
  carried_out_by: langMap.nullish(),
  /** Every money event (sanction, release, spend, completion), oldest first. */
  paper_trail: z.array(z.object({
    type: z.string(),
    stage: z.string().nullable(),
    on: z.string().nullable(),
    order_reference: z.string().nullable(),
    amount_paise: fact(z.number()).nullable(),
    source: z.string().nullable(),
    source_card: sourceCard.nullable(),
  })).optional(),
});
export type WorkDetail = z.infer<typeof workDetail>;

/** GET /promises/{id} (8.3). */
export const promiseRecordApi = promiseApi.extend({
  evidence: z.array(z.object({
    work_id: z.string(),
    title: langMap.nullable(),
    status_code: z.string(),
  })),
  timeline: z.array(z.object({
    id: z.string(),
    kind: z.string().nullable(),
    event_on: fact(z.string()).nullable(),
    documented_quantity: fact(z.number()).nullable(),
    work: z.object({
      id: z.string(),
      title: langMap.nullable(),
      status_code: z.string(),
    }).nullable(),
    source: sourceCard.nullable(),
  })).optional(),
  government_statements: z.array(z.object({
    id: z.string(),
    issued_by: fact(langMap).nullable(),
    statement: fact(langMap).nullable(),
    issued_on: fact(z.string()).nullable(),
    source: sourceCard.nullable(),
  })).optional(),
  places: z.array(z.object({
    id: z.string(),
    name: langMap,
    type: z.string().optional(),
  })).optional(),
  manifesto: z.object({
    id: z.string(),
    title: langMap.nullable(),
    issuer: z.object({
      id: z.string().nullable(),
      name: langMap.nullable(),
    }),
  }).nullish(),
  manifesto_page: z.number().nullish(),
  department: z.object({
    id: z.string().nullable(),
    name: langMap,
  }).nullish(),
  due_on: fact(z.string()).nullish(),
});
export type PromiseRecordApi = z.infer<typeof promiseRecordApi>;

/** GET /funds?place=. */
export const funds = z.object({
  coverage: z.object({
    funds: code<Coverage>(),
  }),
  place: placeRef.omit({ number: true }),
  positions: z.array(z.object({
    id: z.string(),
    financial_year_start: z.number(),
    /** The date of the statement this row was read from; a fund keeps every statement (history). */
    as_of: z.string().nullable(),
    /** True on the newest statement of its fund and year: the one to count. */
    is_latest: z.boolean(),
    fund: z.object({
      id: z.string(),
      group: z.string().nullable(),
      name: langMap,
    }),
    allocated_paise: fact(z.number()).nullable(),
    sanctioned_paise: fact(z.number()).nullable(),
    released_paise: fact(z.number()).nullable(),
    spent_paise: fact(z.number()).nullable(),
  })),
});
export type Funds = z.infer<typeof funds>;

/** GET /loans?place=. `debt` is null when no loans are loaded; its total is null when no loan states a balance. */
export const loans = z.object({
  debt: z.object({
    outstanding_paise: z.number().nullable(),
    loan_count: z.number(),
    balance_as_of: z.string().nullable(),
  }).nullable(),
  loans: z.array(z.object({
    id: z.string(),
    outstanding_paise: fact(z.number()).nullable(),
    borrowed_paise: fact(z.number()).nullable(),
  })),
});
export type Loans = z.infer<typeof loans>;

/** GET /overview?place=. */
export const overview = z.object({
  coverage: record<Partial<Record<"funds" | "promises" | "works", Coverage>>>(code<Coverage>()),
  people_in_office: z.number(),
  representation: record<Partial<Record<Level, { party: PartyRefApi; seat_count: number }[]>>>(z.array(z.object({
    party: partyRefApi,
    seat_count: z.number(),
  }))),
  works_by_status: record<Partial<Record<WorkStatus, number>>>(z.number()),
});

// ---- Contests (docs §15)
const contestTotals = z.object({
  electors: fact(z.number()).nullable(),
  votes_polled: fact(z.number()).nullable(),
  valid_votes: fact(z.number()).nullable(),
  rejected_votes: fact(z.number()).nullable(),
  nota_votes: fact(z.number()).nullable(),
  tendered_votes: fact(z.number()).nullable(),
});
export type ContestTotals = z.infer<typeof contestTotals>;

/** One row of GET /contests: one seat in one election. The margin is null when no winner or not every vote is recorded. */
export const contestListItem = contestTotals.extend({
  id: z.string(),
  election: z.object({
    id: z.string(),
    name: langMap.nullable(),
    year: z.number(),
    count_on: z.string().nullable(),
  }),
  seat: placeRef,
  /** The candidates' votes added up, without NOTA. */
  valid_votes_calculated: z.number().nullable(),
  turnout_pct: z.number().nullable(),
  margin_votes: z.number().nullable(),
  margin_pct_points: z.number().nullable(),
});
export type ContestListItem = z.infer<typeof contestListItem>;

/** GET /contests/{id}: every candidate, in result order. */
export const contestDetail = contestListItem.extend({
  candidates: z.array(z.object({
    candidacy_id: z.string(),
    person: z.object({
      id: z.string(),
      name: langMap,
    }),
    party: fact(partyRefApi).nullable(),
    votes: fact(z.number()).nullable(),
    vote_share_pct: z.number().nullable(),
    position: z.number().nullable(),
    /** A sourced `true` for the recorded winner, a bare `false` for the others, null when no result is recorded (#74). */
    declared_winner: z.union([fact(z.literal(true)), z.object({
      value: z.literal(false),
    })]).nullable(),
  })),
});
export type ContestDetail = z.infer<typeof contestDetail>;

/** GET /affidavits/{id} (4.2): everything as declared in the affidavit. */
export const declaration = declarationSummary.extend({
  person: z.object({
    id: z.string(),
    name: langMap,
    slug: z.string().optional(),
    photo: z.string().nullable(),
  }).nullable(),
  party: fact(partyRefApi).nullable(),
  name_in_affidavit: fact(z.string()).nullable(),
  education: z.array(z.object({
    id: z.string(),
    qualification: fact(langMap).nullable(),
    institution: fact(langMap).nullable(),
    year: fact(z.string()).nullable(),
  })),
  assets: z.array(z.object({
    id: z.string(),
    kind: code<"movable" | "immovable">().nullable(),
    type: z.string().nullable(),
    owner: z.string().nullable(),
    amount_paise: fact(z.number()).nullable(),
    description: fact(langMap).nullable(),
    is_subtotal: z.boolean(),
  })),
  liabilities: z.array(z.object({
    id: z.string(),
    type: z.string().nullable(),
    owner: z.string().nullable(),
    amount_paise: fact(z.number()).nullable(),
    description: fact(langMap).nullable(),
  })),
  cases: z.array(z.object({
    id: z.string(),
    case_number: fact(z.string()).nullable(),
    court: fact(langMap).nullable(),
    sections: fact(z.string()).nullable(),
    declared_status: fact(z.string()).nullable(),
    convicted: fact(z.boolean()).nullable(),
    court_check: z.object({
      status: fact(z.string()).nullable(),
      checked_on: z.string().nullable(),
      next_hearing_on: z.string().nullable(),
      judgment_on: z.string().nullable(),
    }).nullable(),
  })),
  source: sourceCard.nullable(),
});

/** GET /manifestos/{id}: the list row, and how many of its promises each topic has. */
export const manifestoDetailApi = manifestoApi.extend({
  topics: z.array(z.object({
    code: z.string(),
    count: z.number(),
    label: langMap.nullable(),
  })),
});
export type ManifestoDetailApi = z.infer<typeof manifestoDetailApi>;

/** A party or front as a party page links it (no slug: look it up in GET /parties). */
const partyLinkApi = z.object({
  id: z.string(),
  short_name: langMap.nullable(),
  name: langMap.nullable(),
});

/** GET /parties item (§14): alphabetical by short name, never ranked. */
export const partyListItem = z.object({
  id: z.string(),
  kind: code<"party" | "front">(),
  slug: z.string(),
  name: langMap,
  short_name: langMap,
  seats: record<Partial<Record<Level, number>>>(z.number()),
});
export type PartyListItem = z.infer<typeof partyListItem>;

/** One dated party-in-front link: `front` on a party's page, `party` on a front's. */
const partyMembershipApi = z.object({
  membership_id: z.string(),
  party: partyLinkApi.nullish(),
  front: partyLinkApi.nullish(),
  from_on: fact(z.string().nullable()).nullable(),
  to_on: fact(z.string().nullable()).nullable(),
  is_current: z.boolean(),
});

/** GET /parties/{id}. `fronts` is null for a front, `members` null for a party. A front's seats count its parties today. */
export const partyDetail = z.object({
  id: z.string(),
  slug: z.string(),
  kind: code<"party" | "front">(),
  name: fact(langMap).nullable(),
  short_name: fact(langMap).nullable(),
  seats: record<Partial<Record<Level, number>>>(z.number()),
  fronts: z.array(partyMembershipApi).nullable(),
  members: z.array(partyMembershipApi).nullable(),
  /** Published manifestos it issued, newest election first. */
  manifestos: z.array(manifestoApi),
  /** Its current MPs, MLAs and local body heads. */
  representatives: z.array(personListItem),
});
export type PartyDetail = z.infer<typeof partyDetail>;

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
      /** "Use my location" may be offered. */
      use_location: boolean;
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
