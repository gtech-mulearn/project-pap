import { mapLocalized, type Lang, type Localized } from "@/lib/i18n";
import type { PastElectionKind } from "@/lib/api/types";

/**
 * Copy for pages filled from the PAP API (places, wards, people, browse, search, projects, source records).
 * Labels only: every name and number on those pages comes from the API.
 * The Malayalam strings that are new here are our translations and need a native check.
 */

type Plural = (n: number, lang: Lang) => string;

const plural =
  (en: [string, string], ml: [string, string]): Plural =>
  (n, lang) =>
    `${n} ${(lang === "en" ? en : ml)[n === 1 ? 0 : 1]}`;

/** Election kinds ("Assembly election 2026"). ML: review */
const liveCopyElectionKinds = {
  assembly: { en: "Assembly election", ml: "നിയമസഭാ തിരഞ്ഞെടുപ്പ്" },
  lok_sabha: { en: "Lok Sabha election", ml: "ലോക്സഭാ തിരഞ്ഞെടുപ്പ്" },
} satisfies Record<PastElectionKind, Localized>;

const noOfficialRecord: Localized = { en: "No official record yet", ml: "ഔദ്യോഗിക രേഖ ഇതുവരെ ഇല്ല" };

export const liveCopy = {
  notAddedYet: { en: "Not added yet", ml: "ഇതുവരെ ചേർത്തിട്ടില്ല" },
  /** v1.2 coverage states (§10.4): why a section is empty. `available` shows the data, so it has no text. */
  coverage: {
    partial: { en: "Some records added; more to come", ml: "ചില രേഖകൾ ചേർത്തു; കൂടുതൽ വരുന്നു" },
    missing: { en: "No official record found", ml: "ഔദ്യോഗിക രേഖ കണ്ടെത്തിയില്ല" },
    requested: { en: "Requested by RTI", ml: "വിവരാവകാശം വഴി ആവശ്യപ്പെട്ടു" },
    not_added_yet: { en: "Not added yet", ml: "ഇതുവരെ ചേർത്തിട്ടില്ല" },
    later_phase: { en: "Coming in a later phase", ml: "അടുത്ത ഘട്ടത്തിൽ വരും" },
  } as Record<string, Localized>,
  /** Past-election views (03 election filter → /browse and the Lok Sabha page). ML drafts: need a native check. */
  election: {
    kinds: liveCopyElectionKinds,
    /** "Lok Sabha election 2019" */
    name: (kind: PastElectionKind, year: number): Localized => mapLocalized((lang) => `${liveCopyElectionKinds[kind][lang]} ${year}`),
    /** A seat with no holder in the API for the chosen term (an empty list is a normal answer). */
    noOfficialRecord,
    /** "MP 2019–2024" / "MLA 2021–2026" (the role in a past term; no "Former"). */
    roleInTerm: (role: Localized, range: string): Localized => mapLocalized((lang) => `${role[lang]} ${range}`),
    /** One line under the filter and on the Lok Sabha page when an option other than "Now" is chosen. */
    showing: (election: Localized, range: string): Localized => ({
      en: `Showing ${election.en} (${range}). Not the current representatives.`,
      ml: `${election.ml} (${range}) ആണ് കാണിക്കുന്നത്. നിലവിലെ പ്രതിനിധികളല്ല.`,
    }),
    /** Lok Sabha page, about the chain's MP pill when a Lok Sabha election is chosen. ML: needs a native check. */
    chainMp: (election: Localized, range: string): Localized => ({
      en: `MP from ${election.en} (${range}). Not the current MP.`,
      ml: `${election.ml} (${range})-ലെ എം.പി. നിലവിലെ എം.പി അല്ല.`,
    }),
    /** Lok Sabha page, "Who represents" while it still shows today's MP. ML: needs a native check. */
    currentMp: {
      en: "Current MP. The election filter doesn't change this section yet.",
      ml: "നിലവിലെ എം.പി. തിരഞ്ഞെടുപ്പ് ഫിൽട്ടർ ഈ ഭാഗത്തെ ഇതുവരെ മാറ്റുന്നില്ല.",
    } as Localized,
  },
  /** Shown where a list is empty: an empty answer is not proof that nothing exists. */
  noPeople: {
    en: "No one in office has been added for this place yet.",
    ml: "ഈ സ്ഥലത്തെ ജനപ്രതിനിധികളെ ഇതുവരെ ചേർത്തിട്ടില്ല.",
  },
  levels: {
    mp: { en: "Lok Sabha", ml: "ലോക്സഭ" },
    mla: { en: "Assembly", ml: "നിയമസഭ" },
    ward_member: { en: "Ward", ml: "വാർഡ്" },
  },
  /** Local body kinds: short (chain, rows) and the page eyebrow. */
  localBodyTypes: {
    mty: { en: "Municipality", ml: "നഗരസഭ" },
    mcorp: { en: "Corporation", ml: "കോർപ്പറേഷൻ" },
    gp: { en: "Grama panchayat", ml: "ഗ്രാമപഞ്ചായത്ത്" },
  } as Record<string, Localized>,
  localBodyEyebrows: {
    mty: { en: "Municipality", ml: "നഗരസഭ" },
    mcorp: { en: "Municipal corporation", ml: "മുനിസിപ്പൽ കോർപ്പറേഷൻ" },
    gp: { en: "Grama panchayat", ml: "ഗ്രാമപഞ്ചായത്ത്" },
  } as Record<string, Localized>,
  localBody: { en: "Local body", ml: "തദ്ദേശ സ്ഥാപനം" },
  roles: {
    standing_committee_chairperson: { en: "Chairperson", ml: "ചെയർപേഴ്സൺ" },
    standing_committee_member: { en: "Member", ml: "അംഗം" },
    mp: { en: "MP", ml: "എം.പി" },
    mla: { en: "MLA", ml: "എം.എൽ.എ" },
    chairperson: { en: "Chairperson", ml: "ചെയർപേഴ്സൺ" },
    mayor: { en: "Mayor", ml: "മേയർ" },
    president: { en: "President", ml: "പ്രസിഡന്റ്" },
    councillor: { en: "Councillor", ml: "കൗൺസിലർ" },
    member: { en: "Member", ml: "അംഗം" },
    /** State government offices ("Chief Minister, Keralam"). ML: needs a native check. */
    chief_minister: { en: "Chief Minister", ml: "മുഖ്യമന്ത്രി" },
    minister: { en: "Minister", ml: "മന്ത്രി" },
  } as Record<string, Localized>,
  placeTypes: {
    lok_sabha_constituency: { en: "Lok Sabha constituency", ml: "ലോക്സഭാ മണ്ഡലം" },
    assembly_constituency: { en: "Assembly constituency", ml: "നിയമസഭാ മണ്ഡലം" },
    local_body: { en: "Local body", ml: "തദ്ദേശ സ്ഥാപനം" },
    ward: { en: "Ward", ml: "വാർഡ്" },
  } as Record<string, Localized>,
  ward: (n: number): Localized => ({ en: `Ward ${n}`, ml: `വാർഡ് ${n}` }),
  constituencyNo: (n: number): Localized => ({ en: `Constituency no. ${n}`, ml: `മണ്ഡലം നമ്പർ ${n}` }),
  oneOfIn: (n: number, pc: Localized): Localized => ({
    en: `one of ${n} in ${pc.en} Lok Sabha constituency`,
    ml: `${pc.ml} ലോക്സഭാ മണ്ഡലത്തിലെ ${n}-ൽ ഒന്ന്`,
  }),
  inAssembly: (ac: Localized): Localized => ({
    en: `in ${ac.en} assembly constituency`,
    ml: `${ac.ml} നിയമസഭാ മണ്ഡലത്തിൽ`,
  }),
  assemblyName: (ac: Localized): Localized => ({ en: `${ac.en} assembly constituency`, ml: `${ac.ml} നിയമസഭാ മണ്ഡലം` }),
  lokSabhaName: (pc: Localized): Localized => ({ en: `${pc.en} Lok Sabha constituency`, ml: `${pc.ml} ലോക്സഭാ മണ്ഡലം` }),
  spansAssembly: (n: number): Localized => ({ en: `spans ${n} assembly constituencies`, ml: `${n} നിയമസഭാ മണ്ഡലങ്ങളിലായി` }),
  /** `range` from officeTermRange ("2025–2030"). ML "കാലാവധി 2025–2030" (was "2025 മുതൽ 2030 വരെ"): needs a native check. */
  councilTerm: (range: string): Localized => ({ en: `Council term ${range}`, ml: `കൗൺസിൽ കാലാവധി ${range}` }),
  /** ML: needs a native check (as councilTerm). */
  panchayatTerm: (range: string): Localized => ({ en: `Panchayat committee term ${range}`, ml: `ഭരണസമിതി കാലാവധി ${range}` }),
  /** `range` from officeTermRange ("2024–2029"); the same digits in both languages. */
  term: (range: string): Localized => ({ en: `Term ${range}`, ml: `കാലാവധി ${range}` }),
  counts: {
    wards: plural(["ward", "wards"], ["വാർഡ്", "വാർഡുകൾ"]),
    councillors: plural(["councillor", "councillors"], ["കൗൺസിലർ", "കൗൺസിലർമാർ"]),
    members: plural(["member", "members"], ["അംഗം", "അംഗങ്ങൾ"]),
    localBodies: plural(["local body", "local bodies"], ["തദ്ദേശ സ്ഥാപനം", "തദ്ദേശ സ്ഥാപനങ്ങൾ"]),
    assembly: plural(["assembly constituency", "assembly constituencies"], ["നിയമസഭാ മണ്ഡലം", "നിയമസഭാ മണ്ഡലങ്ങൾ"]),
    mlas: plural(["MLA", "MLAs"], ["എം.എൽ.എ", "എം.എൽ.എമാർ"]),
    mty: plural(["municipality", "municipalities"], ["നഗരസഭ", "നഗരസഭകൾ"]),
    mcorp: plural(["corporation", "corporations"], ["കോർപ്പറേഷൻ", "കോർപ്പറേഷനുകൾ"]),
    gp: plural(["grama panchayat", "grama panchayats"], ["ഗ്രാമപഞ്ചായത്ത്", "ഗ്രാമപഞ്ചായത്തുകൾ"]),
    works: plural(["work", "works"], ["പ്രവൃത്തി", "പ്രവൃത്തികൾ"]),
  },
  localBodies: { en: "Local bodies", ml: "തദ്ദേശ സ്ഥാപനങ്ങൾ" },
  assemblyConstituencies: { en: "Assembly constituencies", ml: "നിയമസഭാ മണ്ഡലങ്ങൾ" },
  wards: { en: "Wards", ml: "വാർഡുകൾ" },
  whoRepresents: (name: Localized): Localized => ({ en: `Who represents ${name.en}`, ml: `${name.ml}-നെ ആര് പ്രതിനിധീകരിക്കുന്നു` }),
  whoHeads: {
    mty: { en: "Who heads the municipality", ml: "നഗരസഭയെ നയിക്കുന്നത്" },
    mcorp: { en: "Who heads the corporation", ml: "കോർപ്പറേഷനെ നയിക്കുന്നത്" },
    gp: { en: "Who heads the panchayat", ml: "പഞ്ചായത്തിനെ നയിക്കുന്നത്" },
  } as Record<string, Localized>,
  peopleIntro: { en: "From your ward up to Parliament.", ml: "നിങ്ങളുടെ വാർഡ് മുതൽ പാർലമെന്റ് വരെ." },
  localBodyNote: {
    en: "Funds are allocated through the State Finance Commission. Local body projects are not shown in this phase.",
    ml: "ഫണ്ട് സംസ്ഥാന ധനകാര്യ കമ്മീഷൻ വഴി അനുവദിക്കുന്നു. പ്രാദേശിക സ്ഥാപനങ്ങളുടെ പദ്ധതികൾ ഈ ഘട്ടത്തിൽ കാണിക്കുന്നില്ല.",
  },
  memberOf: (role: Localized, name: Localized): Localized => ({ en: `${role.en}: ${name.en}`, ml: `${role.ml}: ${name.ml}` }),
  funds: {
    title: { en: "Funds and debt", ml: "ഫണ്ടും കടവും" },
    funds: { en: "Funds", ml: "ഫണ്ടുകൾ" },
    loans: { en: "Loans outstanding", ml: "തിരിച്ചടയ്ക്കാനുള്ള വായ്പ" },
    released: { en: "released", ml: "വിട്ടുനൽകി" },
    sanctioned: { en: "sanctioned", ml: "അനുവദിച്ചു" },
    allocated: { en: "allocated", ml: "വകയിരുത്തി" },
  },
  /** Malayalam names of the API's topic codes, which it sends without labels. ML drafts: need a native check. */
  topics: {
    agriculture: "കൃഷി",
    drinking_water: "കുടിവെള്ളം",
    education: "വിദ്യാഭ്യാസം",
    electricity: "വൈദ്യുതി",
    employment: "തൊഴിൽ",
    environment: "പരിസ്ഥിതി",
    fisheries: "മത്സ്യബന്ധനം",
    governance: "ഭരണം",
    health: "ആരോഗ്യം",
    housing: "പാർപ്പിടം",
    industry: "വ്യവസായം",
    law_and_order: "ക്രമസമാധാനം",
    other: "മറ്റുള്ളവ",
    roads: "റോഡുകൾ",
    sanitation: "ശുചിത്വം",
    social_welfare: "സാമൂഹ്യക്ഷേമം",
    sports_and_culture: "കായികവും സംസ്കാരവും",
    tourism: "വിനോദസഞ്ചാരം",
    transport: "ഗതാഗതം",
    women_and_children: "സ്ത്രീകളും കുട്ടികളും",
  } as Record<string, string>,
  projects: {
    title: (name: Localized): Localized => ({ en: `Projects in ${name.en}`, ml: `${name.ml}-ലെ പദ്ധതികൾ` }),
    mpFund: { en: "MP fund (MPLADS) and its projects", ml: "എം.പി ഫണ്ട് (എം.പി.ലാഡ്സ്), പദ്ധതികൾ" },
    notAdded: { en: "Works not added yet", ml: "പ്രവൃത്തികൾ ഇതുവരെ ചേർത്തിട്ടില്ല" },
    eyebrow: { en: "Projects", ml: "പദ്ധതികൾ" },
    intro: {
      en: "Works with an official order or payment, by fund. A status changes only when an official document is linked.",
      ml: "ഔദ്യോഗിക ഉത്തരവോ പണമടവോ ഉള്ള പ്രവൃത്തികൾ, ഫണ്ട് തിരിച്ച്. ഔദ്യോഗിക രേഖ ചേർക്കുമ്പോൾ മാത്രമേ നില മാറൂ.",
    },
    empty: {
      en: "Works for this place have not been added yet. This does not mean that nothing was built.",
      ml: "ഈ സ്ഥലത്തെ പ്രവൃത്തികൾ ഇതുവരെ ചേർത്തിട്ടില്ല. ഒന്നും നിർമ്മിച്ചിട്ടില്ല എന്ന് ഇതിനർത്ഥമില്ല.",
    },
    all: { en: "All", ml: "എല്ലാം" },
    status: {
      completed: { en: "Completed", ml: "പൂർത്തിയായി" },
      in_progress: { en: "In progress", ml: "നടക്കുന്നു" },
      modified: { en: "Modified", ml: "മാറ്റം വരുത്തി" },
      stalled: { en: "Stalled", ml: "നിലച്ചു" },
      dropped: { en: "Dropped", ml: "ഉപേക്ഷിച്ചു" },
      no_record: noOfficialRecord,
    } as Record<string, Localized>,
  },
  records: {
    received: { en: "received", ml: "ലഭിച്ചു" },
    /** v1.2 `case_status` codes (declared status and court record). */
    caseStatus: {
      pending: { en: "Pending", ml: "തീർപ്പാകാത്തത്" },
      charges_framed: { en: "Charges framed", ml: "കുറ്റം ചുമത്തി" },
      convicted: { en: "Convicted", ml: "ശിക്ഷിക്കപ്പെട്ടു" },
      acquitted: { en: "Acquitted", ml: "കുറ്റവിമുക്തനാക്കി" },
      discharged: { en: "Discharged", ml: "ഒഴിവാക്കി" },
      other: { en: "Other", ml: "മറ്റുള്ളവ" },
    } as Record<string, Localized>,
    /** v1.2 `education` codes (highest_education). */
    education: {
      illiterate: { en: "Not literate", ml: "സാക്ഷരനല്ല" },
      literate: { en: "Literate", ml: "സാക്ഷരൻ" },
      below_10th: { en: "Below 10th", ml: "പത്താം ക്ലാസിന് താഴെ" },
      "10th": { en: "10th pass", ml: "പത്താം ക്ലാസ്" },
      "12th": { en: "12th pass", ml: "പന്ത്രണ്ടാം ക്ലാസ്" },
      diploma: { en: "Diploma", ml: "ഡിപ്ലോമ" },
      graduate: { en: "Graduate", ml: "ബിരുദം" },
      graduate_professional: { en: "Graduate professional", ml: "പ്രൊഫഷണൽ ബിരുദം" },
      post_graduate: { en: "Post graduate", ml: "ബിരുദാനന്തര ബിരുദം" },
      doctorate: { en: "Doctorate", ml: "ഡോക്ടറേറ്റ്" },
      not_given: { en: "Not given", ml: "നൽകിയിട്ടില്ല" },
    } as Record<string, Localized>,
    /** v1.2 `target_unit` codes of a promise's progress. */
    units: {
      homes: { en: "homes", ml: "വീടുകൾ" },
      households: { en: "households", ml: "കുടുംബങ്ങൾ" },
      persons: { en: "people", ml: "ആളുകൾ" },
      jobs: { en: "jobs", ml: "തൊഴിലുകൾ" },
      km: { en: "km", ml: "കി.മീ" },
      bridges: { en: "bridges", ml: "പാലങ്ങൾ" },
      buildings: { en: "buildings", ml: "കെട്ടിടങ്ങൾ" },
      schools: { en: "schools", ml: "സ്കൂളുകൾ" },
      hospitals: { en: "hospitals", ml: "ആശുപത്രികൾ" },
      beds: { en: "beds", ml: "കിടക്കകൾ" },
      connections: { en: "connections", ml: "കണക്ഷനുകൾ" },
    } as Record<string, Localized>,
    /** v1.2 `stage` codes (a site check's stage seen). */
    stage: {
      sanctioned_only: { en: "Sanctioned only", ml: "അനുമതി മാത്രം" },
      tender_stage: { en: "Tender stage", ml: "ടെൻഡർ ഘട്ടം" },
      work_started: { en: "Work started", ml: "പണി തുടങ്ങി" },
      work_stopped: { en: "Work stopped", ml: "പണി നിർത്തി" },
      completed: { en: "Completed", ml: "പൂർത്തിയായി" },
      cancelled: { en: "Cancelled", ml: "റദ്ദാക്കി" },
      not_known: { en: "Not known", ml: "അറിയില്ല" },
    } as Record<string, Localized>,
    /** The MPLADS scheme's name, for the Malayalam page (the API gives it in English only). */
    mpladsName: { ml: "പാർലമെന്റ് അംഗങ്ങളുടെ പ്രാദേശിക വികസന പദ്ധതി (എം.പി.ലാഡ്സ്)" },
    /** A work's paper-trail step types (API `money_event.event_type_code`, #101). */
    step: {
      administrative_sanction: { en: "Administrative sanction", ml: "ഭരണാനുമതി" },
      technical_sanction: { en: "Technical sanction", ml: "സാങ്കേതികാനുമതി" },
      revised_order: { en: "Revised order", ml: "പുതുക്കിയ ഉത്തരവ്" },
      work_order: { en: "Work order", ml: "വർക്ക് ഓർഡർ" },
      release: { en: "Money released", ml: "തുക വിട്ടുനൽകി" },
      other_payment: { en: "Payment", ml: "പണം നൽകി" },
      running_bill: { en: "Running bill paid", ml: "റണ്ണിംഗ് ബിൽ നൽകി" },
      final_bill: { en: "Final bill paid", ml: "അന്തിമ ബിൽ നൽകി" },
      completion_report: { en: "Completion reported", ml: "പൂർത്തീകരണം റിപ്പോർട്ട് ചെയ്തു" },
      completion_certificate: { en: "Completion certificate", ml: "പൂർത്തീകരണ സർട്ടിഫിക്കറ്റ്" },
      utilisation_certificate: { en: "Utilisation certificate", ml: "വിനിയോഗ സർട്ടിഫിക്കറ്റ്" },
      stop_order: { en: "Stop order", ml: "നിർത്തിവയ്ക്കൽ ഉത്തരവ്" },
      cancellation: { en: "Cancelled", ml: "റദ്ദാക്കി" },
    } as Record<string, Localized>,
    manifestoPage: (title: Localized, page: number): Localized => ({
      en: `${title.en} · page ${page}`,
      ml: `${title.ml} · പേജ് ${page}`,
    }),
    progress: (done: number | null, target: number, unit: Localized): Localized => ({
      en: `${done ?? "—"} of ${target} ${unit.en}, in official records`,
      ml: `${target} ${unit.ml}യിൽ ${done ?? "—"}, ഔദ്യോഗിക രേഖകൾ പ്രകാരം`,
    }),
    linkedWork: { en: "Linked by an official record", ml: "ഔദ്യോഗിക രേഖ വഴി ബന്ധിപ്പിച്ചത്" },
  },
  glance: {
    representativesCaption: (mp: number, mla: number): Localized => ({
      en: `${mp} ${mp === 1 ? "MP" : "MPs"} and ${mla} ${mla === 1 ? "MLA" : "MLAs"}`,
      ml: `${mp} ${mp === 1 ? "എം.പി" : "എം.പിമാർ"}, ${mla} ${mla === 1 ? "എം.എൽ.എ" : "എം.എൽ.എമാർ"}`,
    }),
  },
  person: {
    offices: { en: "Offices", ml: "പദവികൾ" },
    elections: { en: "Elections", ml: "തിരഞ്ഞെടുപ്പുകൾ" },
    current: { en: "Current", ml: "നിലവിൽ" },
    past: { en: "Past", ml: "മുൻപ്" },
    won: { en: "Won", ml: "വിജയിച്ചു" },
    position: (n: number): Localized => ({ en: `Position ${n}`, ml: `സ്ഥാനം ${n}` }),
    candidate: { en: "Candidate", ml: "സ്ഥാനാർഥി" },
    votes: (votes: string, pct: number | null): Localized => ({
      en: `${votes} votes${pct === null ? "" : ` (${pct}%)`}`,
      ml: `${votes} വോട്ട്${pct === null ? "" : ` (${pct}%)`}`,
    }),
    notInOffice: { en: "Not in office now", ml: "ഇപ്പോൾ പദവിയിലില്ല" },
    /** A past office when the person holds none now: "Former MLA". ML "മുൻ" + office: needs a native check. */
    former: (role: Localized): Localized => ({ en: `Former ${role.en}`, ml: `മുൻ ${role.ml}` }),
    profile: { en: "Profile", ml: "പ്രൊഫൈൽ" },
    declarationNotAdded: {
      en: "The declaration (affidavit) has not been added yet.",
      ml: "സത്യവാങ്മൂലം ഇതുവരെ ചേർത്തിട്ടില്ല.",
    },
    declarationsAdded: (n: number): Localized => ({ en: `${n} declarations added.`, ml: `${n} സത്യവാങ്മൂലങ്ങൾ ചേർത്തു.` }),
    declarationLink: { en: "Full declaration ›", ml: "പൂർണ്ണ സത്യവാങ്മൂലം ›" },
    manifestoLink: { en: "Manifesto ›", ml: "പ്രകടനപത്രിക ›" },
    nameSource: { en: "Name from the official record ›", ml: "പേര് ഔദ്യോഗിക രേഖയിൽ നിന്ന് ›" },
    /** Person header photo: zoom button and its dialog's close button. */
    viewPhoto: (name: Localized): Localized => ({ en: `View photo of ${name.en}`, ml: `${name.ml}-ന്റെ ഫോട്ടോ കാണുക` }),
    closePhoto: { en: "Close photo", ml: "ഫോട്ടോ അടയ്ക്കുക" },
  },
  source: {
    usedBy: { en: "Cited by", ml: "ഉപയോഗിച്ചത്" },
    records: plural(["record", "records"], ["രേഖ", "രേഖകൾ"]),
    types: {
      sec_member_record: { en: "Elected member record", ml: "തിരഞ്ഞെടുക്കപ്പെട്ട അംഗത്തിന്റെ രേഖ" },
      form_20: { en: "Form 20 (booth-wise result)", ml: "ഫോം 20 (ബൂത്ത് തിരിച്ചുള്ള ഫലം)" },
      reference_listing: { en: "Reference listing", ml: "റഫറൻസ് പട്ടിക" },
    } as Record<string, Localized>,
  },
  search: {
    tooShort: { en: "Type at least 2 characters to search.", ml: "തിരയാൻ കുറഞ്ഞത് 2 അക്ഷരങ്ങൾ ടൈപ്പ് ചെയ്യുക." },
    sourceLabel: { en: "Source record", ml: "ഉറവിട രേഖ" },
    projectLabel: { en: "Project", ml: "പദ്ധതി" },
    partyLabel: { en: "Political party", ml: "രാഷ്ട്രീയ പാർട്ടി" },
    frontLabel: { en: "Front (alliance)", ml: "മുന്നണി" },
    promiseLabel: { en: "Promise", ml: "വാഗ്ദാനം" },
  },
  error: {
    eyebrow: { en: "Data service", ml: "ഡാറ്റാ സേവനം" },
    title: { en: "This page could not be loaded", ml: "ഈ പേജ് ലോഡ് ചെയ്യാനായില്ല" },
    description: {
      en: "The data service did not answer as expected. Nothing is shown rather than old or sample figures. Please try again in a minute.",
      ml: "ഡാറ്റാ സേവനം പ്രതീക്ഷിച്ചതുപോലെ മറുപടി നൽകിയില്ല. പഴയതോ മാതൃകാ കണക്കുകളോ കാണിക്കുന്നില്ല. ഒരു മിനിറ്റിനു ശേഷം വീണ്ടും ശ്രമിക്കുക.",
    },
    details: { en: "Details", ml: "വിശദാംശങ്ങൾ" },
    retry: { en: "Try again", ml: "വീണ്ടും ശ്രമിക്കുക" },
  },
  loading: { en: "Loading…", ml: "ലോഡ് ചെയ്യുന്നു…" },
} as const;

/** "Ward" label of a ward member's role, by local body kind (panchayat wards have members). */
export function wardRoleFor(localBodyType: string | null): Localized {
  return localBodyType === "gp" ? liveCopy.roles.member : liveCopy.roles.councillor;
}

/** A role code the copy does not know is shown as sent ("vice_chairperson" → "Vice chairperson"). */
/** v1.2 `committee` codes of a standing committee post: "Works standing committee". */
const COMMITTEES: Record<string, Localized> = {
  works: { en: "Works", ml: "പൊതുമരാമത്ത്" },
  finance: { en: "Finance", ml: "ധനകാര്യ" },
  development: { en: "Development", ml: "വികസന" },
  welfare: { en: "Welfare", ml: "ക്ഷേമകാര്യ" },
  health_education: { en: "Health and education", ml: "ആരോഗ്യ-വിദ്യാഭ്യാസ" },
  other: { en: "Other", ml: "മറ്റ്" },
};

export function committeeLabel(code: string): Localized {
  const name = COMMITTEES[code] ?? { en: code.replace(/_/g, " "), ml: code.replace(/_/g, " ") };
  return { en: `${name.en} standing committee`, ml: `${name.ml} സ്ഥിരം സമിതി` };
}

export function roleLabel(role: string): Localized {
  const known = liveCopy.roles[role];
  if (known) return known;
  const text = role.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
  return { en: text, ml: text };
}
