/**
 * What the console shows around each field so staff know what to type (admin notes N3, N12–N13, N15, N18, N21–N23,
 * N26–N39, N40, N46): a placeholder example, short help, when the field applies, readable labels for list codes,
 * and which records are added from inside another one (N50 rule 1).
 *
 * Fields and codes still come from GET /kinds, and its own `placeholder`, `help` and code `options` win over these
 * (A19): this file covers only what the server leaves out. A field named nowhere simply has no example. The examples are
 * illustrations (the notes ask for them to be checked and the Malayalam reviewed by a native speaker).
 */

type Values = Record<string, string>;
export type FieldHint = { placeholder?: string | ((values: Values) => string | undefined); help?: string; when?: (values: Values) => boolean };

const NAME_ML = "In Malayalam script.";

/** By field key, for every kind that has it. */
const BY_FIELD: Record<string, FieldHint> = {
  "name.en": { placeholder: "Ernakulam" },
  "name.ml": { placeholder: "എറണാകുളം", help: NAME_ML },
  "title.ml": { help: NAME_ML },
  "summary.ml": { help: NAME_ML },
  "statement.ml": { help: NAME_ML },
  "observation.ml": { help: NAME_ML },
  "subject.ml": { help: NAME_ML },
  "decision.ml": { help: NAME_ML },
  "symbol.ml": { help: NAME_ML },
  "promise_text.ml": { help: NAME_ML },
  "role.ml": { placeholder: "സംസ്ഥാന സെക്രട്ടറി", help: NAME_ML },
  "alt.ml": { placeholder: "ഹൈബി ഈഡന്റെ ഛായാചിത്രം", help: NAME_ML },
  start_on: { help: "The date it began." },
  end_on: { help: "Leave empty while it is still going on." },
  to_on: { help: "Leave empty while it still holds." },
  age_at_election: { placeholder: "41" },
  age_at_start: { placeholder: "41" },
  electors: { placeholder: "1324047" },
  total_votes_polled: { placeholder: "894216" },
  nota_votes: { placeholder: "0" },
  rejected_votes: { placeholder: "0" },
  tendered_votes: { placeholder: "0" },
  delimitation_year: { placeholder: "2008" },
  lgd_code: { placeholder: "595", help: "From the LGD directory." },
  "short_name.en": { placeholder: "LDF" },
};

/** By kind and field: overrides BY_FIELD. */
const BY_KIND: Record<string, Record<string, FieldHint>> = {
  person: {
    "name.en": { placeholder: "Hibi Eden", help: "As on the official record, without a title such as Adv. or Dr. (those go in Title)." },
  },
  person_link: {
    url: {
      placeholder: (v) =>
        ({
          wikipedia: "https://en.wikipedia.org/wiki/Hibi_Eden",
          official_profile_page: "https://www.niyamasabha.org/codes/members/m587.htm",
          official_website: "https://www.example.gov.in",
          facebook: "https://www.facebook.com/…",
          instagram: "https://www.instagram.com/…",
          x: "https://x.com/…",
        })[v.link_kind_code] ?? "https://…",
      help: "The full web address, starting with https://.",
    },
  },
  office_term: {
    term_key: { placeholder: "2024", help: "Short key for this term of the post: lower-case letters and digits, such as 2026 or 2031-bye." },
    "portfolio.en": { placeholder: "Minister for Finance", help: "Only for a minister." },
  },
  post: { post_key: { placeholder: "finance", help: "Only for a minister or committee post; leave empty for a seat." } },
  legislature_term: {
    body_place_id: { help: "Only for a local council.", when: (v) => v.body_code === "local_council" },
    term_key: { placeholder: "16", help: "16 for an Assembly; 2025 for a council." },
    "name.en": { placeholder: "16th Kerala Legislative Assembly" },
    "name.ml": { placeholder: "പതിനാറാം കേരള നിയമസഭ", help: NAME_ML },
    seat_count: { placeholder: "140" },
  },
  election: {
    seat_number: { placeholder: "81", help: "Only for a by-election: the number of the seat or ward being filled.", when: (v) => /bye/.test(v.election_type_code ?? "") },
    "name.en": { placeholder: "2026 Kerala Legislative Assembly general election" },
    "name.ml": { placeholder: "2026 കേരള നിയമസഭാ പൊതുതിരഞ്ഞെടുപ്പ്", help: NAME_ML },
    count_on: { help: "Leave empty until it is announced." },
  },
  candidacy: {
    name_on_ballot: { placeholder: "Adv.v.d.satheesan", help: "Exactly as printed on the ballot or result sheet." },
    "symbol.en": { placeholder: "Hand" },
    votes_evm: { placeholder: "470120" },
    votes_postal: { placeholder: "12197" },
    votes_total: { placeholder: "482317" },
  },
  party: { "short_name.en": { placeholder: "CPI(M)" }, "name.en": { placeholder: "Communist Party of India (Marxist)" }, colour_hex: { placeholder: "#E3000F" }, "symbol.en": { placeholder: "Hammer, sickle and star" } },
  front: { "short_name.en": { placeholder: "LDF" }, "name.en": { placeholder: "Left Democratic Front" }, "name.ml": { placeholder: "ഇടതുപക്ഷ ജനാധിപത്യ മുന്നണി", help: NAME_ML } },
  front_membership: { from_on: { help: "The date the party joined the front." }, to_on: { help: "Leave empty while the party is still in the front." } },
  party_position: { "role.en": { placeholder: "State Secretary" }, end_on: { help: "Leave empty if they still hold it." } },
  constituency: {
    eci_number: { placeholder: "81" },
    parent_pc_id: { help: "Only for an Assembly seat: the Lok Sabha seat it lies in.", when: (v) => v.seat_type_code === "ac" },
  },
  local_body: {
    lgd_code: { placeholder: "221839" },
    "name.en": { placeholder: "Kochi Corporation" },
    "name.ml": { placeholder: "കൊച്ചി കോർപ്പറേഷൻ", help: NAME_ML },
    block_panchayat_id: { help: "Only for a grama panchayat.", when: (v) => !v.type_code || v.type_code === "gp" },
  },
  ward: { ward_number: { placeholder: "12" }, "name.en": { placeholder: "Fort Kochi" } },
  pin_code_ward: { pin_code: { placeholder: "682001", help: "6 digits." } },
  place_overlap: { electors_in_part: { placeholder: "48210", help: "Only when the body or ward is partly in the seat." } },
  manifesto: {
    "title.en": { placeholder: "LDF manifesto, 2026 Kerala Legislative Assembly election" },
    page_count: { placeholder: "96" },
    scope_place_id: { help: "Only for a local manifesto." },
  },
  promise: {
    sequence_no: { placeholder: "112", help: "The number in the manifesto." },
    "promise_text.en": { placeholder: "Build 500 homes for fishing families" },
    "department_name.en": { placeholder: "Fisheries Department", help: "Only when the department is not on record." },
    target_quantity: { placeholder: "500" },
  },
  evidence_link: {
    work_id: { help: "Only if the document names this work." },
    documented_quantity: { placeholder: "120" },
    order_target: { placeholder: "500" },
  },
  government_claim: {
    "issued_by.en": { placeholder: "Chief Minister's Office" },
    "statement.en": { placeholder: "97% of 900 promises have been carried out" },
    stated_figure: { placeholder: "873" },
    stated_total: { placeholder: "900" },
  },
  work: {
    "title.en": { placeholder: "Resurfacing of Vyttila–Petta road" },
    project_reference: { placeholder: "G.O.(Rt) No. 1234/2026/LSGD" },
    "implementing_office_name.en": { placeholder: "PWD Roads Division, Ernakulam" },
    "location_description.en": { placeholder: "Vyttila junction to Petta" },
    is_multi_seat: { help: "A statewide or multi-seat project: left out of per-seat totals." },
    proposed_by_name: { placeholder: "Hibi Eden, MP", help: "Exactly as the document names them." },
  },
  money_event: { order_reference: { placeholder: "G.O.(Rt) No. 1234/2026/LSGD" } },
  field_observation: {
    work_id: { help: "The work checked.", when: (v) => v.visit_kind_code !== "ward_sabha_visit" },
    ward_id: { help: "The ward visited.", when: (v) => v.visit_kind_code !== "work_site_check" },
    "observation.en": { placeholder: "Road laid up to Petta; drainage work not started" },
    work_done_pct: { placeholder: "60" },
  },
  affidavit: {
    name_in_affidavit: { placeholder: "V. D. Satheesan" },
    age_at_filing: { placeholder: "61" },
    "occupation.en": { placeholder: "Advocate" },
    declared_case_count: { placeholder: "0" },
    declared_conviction_count: { placeholder: "0" },
  },
  affidavit_education: { "qualification.en": { placeholder: "LLB" }, "institution.en": { placeholder: "Government Law College, Ernakulam" }, year: { placeholder: "1990" } },
  affidavit_asset: {
    line_key: { placeholder: "7(i)" },
    is_subtotal: { help: "Subtotal lines are left out of the totals." },
    "description.en": { placeholder: "Savings deposit, State Bank of India, Ernakulam", help: "As written in the affidavit." },
  },
  affidavit_liability: {
    line_key: { placeholder: "7(i)" },
    "description.en": { placeholder: "Housing loan, Canara Bank", help: "As written in the affidavit." },
  },
  affidavit_case: {
    case_number: { placeholder: "Crime No. 123/2019" },
    sections: { placeholder: "IPC 143, 147" },
    declared_status_code: { help: "A pending case is not a conviction." },
    "court.en": { placeholder: "Judicial First Class Magistrate Court, Ernakulam" },
    "police_station.en": { placeholder: "Ernakulam Town North" },
    "sentence.en": { placeholder: "Fine of ₹1,000", help: "As declared in the affidavit; leave empty when there is none." },
  },
  council_meeting: {
    sitting_number: { placeholder: "45/2026", help: "As in the minutes." },
    "summary.en": { placeholder: "Passed the 2026–27 budget; took up 12 agenda items." },
  },
  council_decision: {
    item_number: { placeholder: "7", help: "As in the minutes." },
    "subject.en": { placeholder: "Repair of Ward 12 drainage" },
    "decision.en": { placeholder: "Approved ₹12 lakh from own funds for the repair." },
  },
  fund_scheme: {
    scheme_code: { placeholder: "MPLADS", help: "The scheme's short code, as the government writes it." },
    "administering_body_name.en": { placeholder: "Ministry of Statistics and Programme Implementation" },
  },
  fund_position: { financial_year_start: { placeholder: "2025", help: "The year it starts: 2025 means 2025–26." } },
  loan: {
    "lender_name.en": { placeholder: "Kerala Infrastructure Investment Fund Board (KIIFB)" },
    agreement_reference: { placeholder: "KIIFB/2024/117" },
    "purpose.en": { placeholder: "Ward 12 drainage" },
    interest_rate_pct: { placeholder: "8.5", help: "A yearly rate, without the % sign." },
    last_repayment_year: { placeholder: "2040" },
  },
  organisation: { "name.en": { placeholder: "PWD Roads Division, Ernakulam" }, "short_name.en": { placeholder: "PWD Roads EKM" } },
  source_record: {
    url: { placeholder: "https://www.niyamasabha.org/codes/members/m587.htm", help: "The web address of the document." },
    "title.en": { placeholder: "Members of the 15th Kerala Legislative Assembly", help: "The document's name, as its page shows it." },
    "title.ml": { placeholder: "പതിനഞ്ചാം കേരള നിയമസഭയിലെ അംഗങ്ങൾ", help: NAME_ML },
    "issuer_name.en": { placeholder: "Kerala Legislative Assembly Secretariat", help: "Who published it: the office, not a person." },
    official_reference: { placeholder: "G.O.(Rt) No. 1234/2026/LSGD", help: "For a government order or circular." },
    document_on: { help: "The date printed on the document, not today's date." },
    page_count: { placeholder: "12" },
    publishable: { help: "Choose No when the document's terms do not allow copying; only the link is kept. It cannot be made republishable again later." },
  },
};

export function fieldHint(kind: string, key: string): FieldHint {
  return { ...BY_FIELD[key], ...BY_KIND[kind]?.[key] };
}

/** Whether a field applies, given what the form holds now (fields that do not apply are hidden and not sent). */
export const fieldApplies = (kind: string, key: string, values: Values) => fieldHint(kind, key).when?.(values) ?? true;

/** Election types that fit the authority (the API refuses the rest: ECI runs Assembly and Lok Sabha, SEC local bodies). */
export function codesFor(kind: string, key: string, codes: string[], values: Values): string[] {
  if (kind === "election" && key === "election_type_code" && values.authority_code) {
    return codes.filter((c) => (values.authority_code === "sec" ? c.startsWith("lb_") : !c.startsWith("lb_")));
  }
  return codes;
}

/**
 * How a link field's choices narrow to what fits the rest of the form (admin notes N21–N23, A10, A21): the filter
 * sent to GET /options/{kind} (any field key, `for_post`, `for_election`), from the values already filled in. Null
 * while the value it depends on is still empty: then every record of the kind is offered.
 */
export function narrowFor(kind: string, key: string, values: Values): Record<string, string> | null {
  const rule: Record<string, () => Record<string, string> | null> = {
    // A House term of the post's own House (the current one is picked for you).
    "office_term/legislature_term_id": () => (values.post_id ? { for_post: values.post_id } : null),
    // A seat that fits the election's type (Assembly seats for an Assembly election, wards for a local one).
    "contest/seat_id": () => (values.election_id ? { for_election: values.election_id } : null),
    // A party position's role is one of the same party's roles.
    "party_position/party_role_id": () => (values.party_id ? { party_id: values.party_id } : null),
    // An Assembly seat sits in a Lok Sabha seat of the same delimitation.
    "constituency/parent_pc_id": () => ({ seat_type_code: "pc", ...(values.delimitation_year && { delimitation_year: values.delimitation_year }) }),
    // A grama panchayat belongs to a block panchayat.
    "local_body/block_panchayat_id": () => ({ type_code: "bp" }),
    "work/assembly_seat_id": () => ({ seat_type_code: "ac" }),
    "place_overlap/assembly_seat_id": () => ({ seat_type_code: "ac" }),
  };
  return rule[`${kind}/${key}`]?.() ?? null;
}

/** Readable labels for list codes (N40: "By-election", not by_election). Codes not named here are turned into words. */
export const CODE_LABELS: Record<string, string> = {
  // Coverage register datasets whose words alone read badly.
  mps: "MPs",
  mlas: "MLAs",
  results_assembly_and_lok_sabha: "Results (Assembly and Lok Sabha)",
  affidavits_mla_and_mp_candidates: "Affidavits (MLA and MP candidates)",
  works_mp_fund: "Works (MP fund)",
  works_mla_fund: "Works (MLA fund)",
  mp_questions_and_attendance: "MP questions and attendance",
  rti_requests: "RTI requests",
  eci: "Election Commission of India",
  sec: "State Election Commission",
  ac_general: "Assembly general election",
  ac_bye: "Assembly by-election",
  pc_general: "Lok Sabha general election",
  pc_bye: "Lok Sabha by-election",
  lb_general: "Local body general election",
  lb_bye: "Local body by-election",
  ac: "Assembly seat",
  pc: "Lok Sabha seat",
  lok_sabha: "Lok Sabha",
  state_assembly: "State Assembly",
  local_council: "Local council",
  mla: "MLA",
  mp: "MP",
  x: "X (Twitter)",
  official_profile_page: "Official profile page",
  work_site_check: "Site check of a work",
  ward_sabha_visit: "Ward sabha visit",
  gp: "Grama panchayat",
  bp: "Block panchayat",
  dp: "District panchayat",
  mty: "Municipality",
  mcorp: "Corporation",
  affidavit_form_26: "Affidavit (Form 26)",
  form_20: "Form 20",
  sc: "SC",
  st: "ST",
};

/**
 * Records added from inside another record's page, linked to it by the page (N50 rule 1, D11–D25): parent kind →
 * the child kinds and the child's field that points to the parent. The child form fills that field and hides it.
 */
export const CHILDREN: Record<string, { kind: string; field: string }[]> = {
  person: [
    { kind: "person_link", field: "person_id" },
    { kind: "office_term", field: "person_id" },
    { kind: "candidacy", field: "person_id" },
    { kind: "party_position", field: "person_id" },
  ],
  candidacy: [{ kind: "affidavit", field: "candidacy_id" }],
  election: [{ kind: "contest", field: "election_id" }],
  party: [{ kind: "party_role", field: "party_id" }],
  front: [{ kind: "front_membership", field: "front_id" }],
  local_body: [
    { kind: "ward", field: "local_body_id" },
    { kind: "local_body_district", field: "local_body_id" },
    { kind: "place_overlap", field: "place_id" },
    { kind: "council_meeting", field: "local_body_id" },
  ],
  ward: [
    { kind: "place_overlap", field: "place_id" },
    { kind: "pin_code_ward", field: "ward_id" },
  ],
  manifesto: [{ kind: "promise", field: "manifesto_id" }],
  promise: [
    { kind: "promise_place", field: "promise_id" },
    { kind: "evidence_link", field: "promise_id" },
    { kind: "government_claim", field: "subject_id" },
  ],
  work: [
    { kind: "money_event", field: "work_id" },
    { kind: "work_place", field: "work_id" },
    { kind: "field_observation", field: "work_id" },
  ],
  council_meeting: [{ kind: "council_decision", field: "meeting_id" }],
  affidavit: [
    { kind: "affidavit_education", field: "affidavit_id" },
    { kind: "affidavit_asset", field: "affidavit_id" },
    { kind: "affidavit_liability", field: "affidavit_id" },
    { kind: "affidavit_case", field: "affidavit_id" },
  ],
};
