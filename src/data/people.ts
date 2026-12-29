import type { Localized } from "@/lib/i18n";
import { routes, type QuestionStatus } from "@/lib/routes";
import type { PartyRef } from "@/data/parties";
import { getPlace, getWard, type AssemblyConstituency, type LocalBodyPlace } from "@/data/places";
import type { TileIconName } from "@/components/ui/TileIcon";

/**
 * People under /candidate/[slug] (C – Candidate profiles, template T5 "Person"):
 * - 08 MLA (Figma 194:5121 / 194:5390 / 194:5265 / 194:5534): mla, MLA for Kalamassery.
 * - 09 MP (Figma 194:8815 / 194:9078 / 194:8956 / 194:9219): mp, MP for Ernakulam.
 * - 10 Mayor (Figma 194:9341 / 194:9610 / 194:9485 / 194:9754): mayor, Mayor of Kochi Corporation.
 * - 11 Chairperson (Figma 194:9879 / 194:10088 / 194:9993 / 194:10202): chairperson, Kalamassery Municipality.
 * - 12 Ward councillor (Figma 194:10297 / 194:10538 / 194:10427 / 194:10668): councillor, Ward 12.
 * - 13 Full declaration (Figma 194:10779 / 194:11018 / 194:10908 / 194:11147): /candidate/mla/declaration (only the MLA has data).
 * - 22 Niyamasabha questions (Figma 196:6095 / 196:6255 / 196:6415 / 196:6559): /candidate/mla/questions (only the MLA has data).
 * Mock data copied from the Figma frames; names in [brackets] are Figma placeholders.
 * Only the people drawn in Figma have data — other slugs return 404.
 * Chain entries are read from places.ts (stored once), never copied.
 */

type ChainEntry = AssemblyConstituency["chain"][number];

/** Figma "Stat tile" used as a Record tile: a linked headline figure (Slot · Four records, Slot · Activity). */
export type RecordTile = {
  id: string;
  icon: TileIconName;
  label: Localized;
  value: Localized;
  caption: Localized;
  href: string;
};

/**
 * A Niyamasabha question (08 shows the latest few, 22 lists all). `status` drives the 22 tabs;
 * `href` is the source record (go:20; placeholder id until 20 Source record exists).
 */
export type Question = {
  id: string;
  status: QuestionStatus;
  label: Localized;
  title: Localized;
  caption: Localized;
  href: string;
};

export type Person = {
  slug: string;
  /** Avatar text: the office ("ML"), as in the chain. */
  initials: string;
  party: PartyRef;
  name: Localized;
  /** Label/Caps line above the name ("MLA · Kalamassery"). */
  eyebrow: Localized;
  /** Body line under the name. */
  role: Localized;
  term: Localized;
  contact: { mobile: Localized; email: Localized; note: Localized };
  chain: ChainEntry[];
  /** Breadcrumb items between the district and this person (08: the assembly constituency, go:04). */
  parents: { name: Localized; href: string }[];
  /** Slot · Four records. Omitted when only Profile applies (the row is hidden). */
  records?: RecordTile[];
  /** Slot · Role note: one caption line under the records (10: the corporation holds the money). */
  roleNote?: Localized;
  /** Slot · Profile. */
  profile: {
    declaration: { id: string; label: Localized; value: Localized; caption: Localized }[];
    facts: { id: string; label: Localized; value: Localized }[];
    /** Source caption (go:20). */
    source: { label: Localized; href: string };
  };
  /** 13 Full declaration (/candidate/[slug]/declaration). Only people with a declaration in Figma have it; others 404. */
  declaration?: {
    /** Text after the name in the page subtitle ("[MLA name] · ECI Form 26 affidavit, …"). */
    intro: Localized;
    personal: { id: string; label: Localized; value: Localized }[];
    education: Person["profile"]["declaration"][number];
    assets: { facts: { id: string; label: Localized; value: Localized }[]; note: Localized };
    criminalCases: {
      rows: { id: string; label: Localized; title: Localized; caption: Localized; href: string }[];
      note: Localized;
    };
  };
  /** Slot · Activity — MLA only (Niyamasabha). */
  activity?: {
    title: Localized;
    link: { label: Localized; href: string };
    intro: Localized;
    tiles: RecordTile[];
    note: Localized;
    /** Every question in the sample, newest first (22 lists them all; 08 shows the first `latestCount`). */
    questions: Question[];
    /** How many of `questions` the Activity block of the person page (08) shows. */
    latestCount: number;
    /** 22 Niyamasabha questions page. */
    questionsPage: {
      /** Text after the name in the page subtitle ("[MLA name] · 16th Kerala Legislative Assembly, …"). */
      intro: Localized;
      /** Tab labels keep the totals from the records (All 120, Answered 109, Awaiting 11), not the sample count. */
      tabs: Record<"all" | QuestionStatus, Localized>;
      note: Localized;
    };
  };
};

/** Declaration labels shared by the Profile block (08–12) and the Full declaration page (13). */
const declarationLabels = {
  assets: { en: "Assets and liabilities", ml: "സ്വത്തും ബാധ്യതയും" },
  assetsCaption: { en: "Self, spouse and dependants", ml: "സ്വന്തം, ജീവിതപങ്കാളി, ആശ്രിതർ" },
  criminalCases: { en: "Criminal cases", ml: "ക്രിമിനൽ കേസുകൾ" },
  criminalCasesCaption: {
    en: "As declared. A pending case is not a conviction.",
    ml: "പ്രഖ്യാപിച്ചതുപോലെ. നിലവിലുള്ള കേസ് ശിക്ഷയല്ല.",
  },
} satisfies Record<string, Localized>;

/** Copy shared by every person screen. */
export const personCopy = {
  contact: {
    mobile: { en: "Mobile", ml: "മൊബൈൽ" },
    email: { en: "Email", ml: "ഇമെയിൽ" },
  },
  profileTitle: { en: "Profile", ml: "പ്രൊഫൈൽ" },
  /** Profile head link (go:13). */
  fullDeclaration: { en: "Full declaration ›", ml: "പൂർണ്ണ സത്യവാങ്മൂലം ›" },
  /** 13 Full declaration: page title, breadcrumb, phone header and block heads. */
  declarationPage: {
    eyebrow: { en: "Candidate profile", ml: "സ്ഥാനാർഥി പ്രൊഫൈൽ" },
    title: { en: "Full declaration", ml: "പൂർണ്ണ സത്യവാങ്മൂലം" },
    personalDetails: { en: "Personal details", ml: "വ്യക്തിവിവരങ്ങൾ" },
    education: { en: "Education", ml: "വിദ്യാഭ്യാസം" },
    assetsTitle: declarationLabels.assets,
    criminalCasesTitle: declarationLabels.criminalCases,
  },
  /** 22 Niyamasabha questions: label above the title, breadcrumb, phone header; title; accessible name of the tabs. */
  questionsPage: {
    name: { en: "Niyamasabha", ml: "നിയമസഭ" },
    title: { en: "Questions in the Niyamasabha", ml: "നിയമസഭയിലെ ചോദ്യങ്ങൾ" },
    tabsLabel: { en: "Filter questions", ml: "ചോദ്യങ്ങൾ തിരഞ്ഞെടുക്കുക" },
  },
} satisfies Record<string, unknown>;

/** Reads an assembly constituency from places.ts; fails the build if the record moves or changes kind. */
function getAssembly(slug: string): AssemblyConstituency {
  const entry = getPlace(slug);
  if (entry?.kind !== "assembly") throw new Error(`people.ts: "${slug}" is not an assembly constituency in places.ts`);
  return entry.place;
}

/** Reads a local body (municipality, corporation, grama panchayat) from places.ts. */
function getLocalBody(slug: string): LocalBodyPlace {
  const entry = getPlace(slug);
  if (!entry || entry.kind === "assembly" || entry.kind === "lok-sabha") throw new Error(`people.ts: "${slug}" is not a local body in places.ts`);
  return entry.place;
}

const kalamassery = getAssembly("kalamassery");
const [chainMp, chainMla, chainLocalBodies] = kalamassery.chain;
const kalamasseryMunicipality = getLocalBody("kalamassery-municipality");
const [, , chainChairperson, chainMunicipalityWards] = kalamasseryMunicipality.chain;
const kochi = getLocalBody("kochi-corporation");
const ward12 = getWard("ward-12");
if (!ward12) throw new Error('people.ts: "ward-12" is missing in places.ts');
const [, chainMayor, chainKochiWards] = kochi.chain;
/** Kochi Corporation's loans outstanding, stored once on 06 (Funds and debt). */
const kochiLoans = kochi.funds.rows.find((r) => r.id === "loans");
if (!kochiLoans) throw new Error('people.ts: Kochi Corporation has no "loans" row in places.ts');

/* Placeholders and captions that every person frame shows the same way. */
const placeholderContact = {
  mobile: { en: "[+91 mobile number]", ml: "[+91 മൊബൈൽ നമ്പർ]" },
  email: { en: "[official email]", ml: "[ഔദ്യോഗിക ഇമെയിൽ]" },
} satisfies Record<string, Localized>;

const education: Person["profile"]["declaration"][number] = {
  id: "education",
  label: { en: "Education", ml: "വിദ്യാഭ്യാസം" },
  value: { en: "[Degree], [University]", ml: "[ബിരുദം], [സർവകലാശാല]" },
  caption: { en: "Highest qualification, as declared", ml: "പ്രഖ്യാപിച്ച ഉയർന്ന യോഗ്യത" },
};

const profileFacts: Person["profile"]["facts"] = [
  { id: "age", label: { en: "Age", ml: "പ്രായം" }, value: { en: "[Age] years", ml: "[പ്രായം] വയസ്സ്" } },
  { id: "occupation", label: { en: "Occupation", ml: "തൊഴിൽ" }, value: { en: "[Occupation]", ml: "[തൊഴിൽ]" } },
];

/** Profile source caption of local-body roles (State Election Commission declaration). */
const secDeclaration2025: Localized = {
  en: "From the declaration filed with the State Election Commission, 2025.",
  ml: "2025-ൽ സംസ്ഥാന തിരഞ്ഞെടുപ്പ് കമ്മീഷന് നൽകിയ പ്രഖ്യാപനത്തിൽ നിന്ന്.",
};

/** Record tile labels shared by the roles that have them. */
const recordLabels = {
  profile: { en: "Profile", ml: "പ്രൊഫൈൽ" },
  profileCaption: { en: "declared assets · [Degree]", ml: "പ്രഖ്യാപിത സ്വത്ത് · [ബിരുദം]" },
  manifesto: { en: "Manifesto", ml: "പ്രകടനപത്രിക" },
} satisfies Record<string, Localized>;

/** Niyamasabha questions of the MLA (sample), newest first. The first two are the ones 08 shows. */
const mlaQuestions: Question[] = [
  {
    id: "q-412",
    status: "answered",
    label: { en: "Answered · Starred · Q 412", ml: "മറുപടി ലഭിച്ചു · നക്ഷത്രചിഹ്നം · ചോ 412" },
    title: { en: "Delays in piped water supply, Kalamassery", ml: "കളമശ്ശേരിയിലെ പൈപ്പ് ജലവിതരണത്തിലെ കാലതാമസം" },
    caption: {
      en: "To the Minister for Water Resources · answered 8 Oct 2026",
      ml: "ജലവിഭവ മന്ത്രിയോട് · മറുപടി 8 ഒക്ടോ 2026",
    },
    href: routes.record("mla-q-412"), // go:20
  },
  {
    id: "q-655",
    status: "awaiting",
    label: { en: "Awaiting answer · Unstarred · Q 655", ml: "മറുപടി കാത്തിരിക്കുന്നു · ചോ 655" },
    title: {
      en: "Pending cases at Kalamassery taluk hospital",
      ml: "കളമശ്ശേരി താലൂക്ക് ആശുപത്രിയിലെ കെട്ടിക്കിടക്കുന്ന കേസുകൾ",
    },
    caption: {
      en: "To the Minister for Health · asked 6 Oct 2026",
      ml: "ആരോഗ്യ മന്ത്രിയോട് · ചോദിച്ചത് 6 ഒക്ടോ 2026",
    },
    href: routes.record("mla-q-655"), // go:20
  },
  {
    id: "q-598",
    status: "answered",
    label: { en: "Answered · Unstarred · Q 598", ml: "മറുപടി ലഭിച്ചു · ചോ 598" },
    title: { en: "Repair of the HMT junction road", ml: "എച്ച്.എം.ടി ജംഗ്ഷൻ റോഡ് അറ്റകുറ്റപ്പണി" },
    caption: {
      en: "To the Minister for Public Works · answered 1 Oct 2026",
      ml: "പൊതുമരാമത്ത് മന്ത്രിയോട് · മറുപടി 1 ഒക്ടോ 2026",
    },
    href: routes.record("mla-q-598"), // go:20
  },
  {
    id: "q-233",
    status: "answered",
    label: { en: "Answered · Starred · Q 233", ml: "മറുപടി ലഭിച്ചു · നക്ഷത്രചിഹ്നം · ചോ 233" },
    title: { en: "Pollution in the Periyar at Eloor", ml: "ഏലൂരിൽ പെരിയാറിലെ മലിനീകരണം" },
    caption: {
      en: "To the Minister for Environment · answered 24 Jul 2026",
      ml: "പരിസ്ഥിതി മന്ത്രിയോട് · മറുപടി 24 ജൂലൈ 2026",
    },
    href: routes.record("mla-q-233"), // go:20
  },
  {
    id: "q-101",
    status: "answered",
    label: { en: "Answered · Unstarred · Q 101", ml: "മറുപടി ലഭിച്ചു · ചോ 101" },
    title: { en: "Seats in government ITIs, Ernakulam", ml: "എറണാകുളത്തെ സർക്കാർ ഐ.ടി.ഐ സീറ്റുകൾ" },
    caption: {
      en: "To the Minister for Labour · answered 2 Jul 2026",
      ml: "തൊഴിൽ മന്ത്രിയോട് · മറുപടി 2 ജൂലൈ 2026",
    },
    href: routes.record("mla-q-101"), // go:20
  },
];

const mla: Person = {
  slug: "mla",
  initials: "ML",
  party: { short: { en: "IUML" } },
  name: chainMla.name,
  eyebrow: { en: "MLA · Kalamassery", ml: "എം.എൽ.എ · കളമശ്ശേരി" },
  role: { en: "Member of the Legislative Assembly, Kalamassery", ml: "നിയമസഭാംഗം, കളമശ്ശേരി" },
  term: { en: "Term 2026 to 2031", ml: "കാലാവധി 2026 മുതൽ 2031 വരെ" },
  contact: {
    ...placeholderContact,
    note: {
      en: "Contact details as published by the Kerala Legislative Assembly.",
      ml: "ബന്ധപ്പെടാനുള്ള വിവരങ്ങൾ കേരള നിയമസഭ പ്രസിദ്ധീകരിച്ചത്.",
    },
  },
  chain: [
    chainMp, // MP, go:09
    chainMla, // "You are here" — not a link
    { ...chainLocalBodies, href: routes.place(kalamassery.slug) }, // go:04 (on 04 itself this pill jumps to its Local bodies block)
  ],
  parents: [{ name: kalamassery.name, href: routes.place(kalamassery.slug) }], // go:04
  records: [
    {
      id: "profile",
      icon: "user",
      label: recordLabels.profile,
      value: { en: "₹1.9 Cr", ml: "₹1.9 കോടി" },
      caption: recordLabels.profileCaption,
      href: routes.personDeclaration("mla"), // go:13
    },
    {
      id: "manifesto",
      icon: "ballot",
      label: recordLabels.manifesto,
      value: { en: "12 of 40", ml: "40-ൽ 12" },
      caption: { en: "promises completed", ml: "വാഗ്ദാനങ്ങൾ പൂർത്തിയായി" },
      href: routes.manifesto("mla"), // go:14
    },
    {
      id: "projects",
      icon: "works",
      label: { en: "Projects", ml: "പദ്ധതികൾ" },
      value: { en: "29", ml: "29" },
      caption: { en: "projects in Kalamassery", ml: "കളമശ്ശേരിയിലെ പദ്ധതികൾ" },
      href: routes.projectsIn(kalamassery.slug), // go:16
    },
    {
      id: "funds",
      icon: "rupee",
      label: { en: "MLA funds", ml: "എം.എൽ.എ ഫണ്ട്" },
      value: { en: "Not added yet", ml: "ഇതുവരെ ചേർത്തിട്ടില്ല" },
      caption: { en: "MLA fund allocated, 2026-27", ml: "എം.എൽ.എ ഫണ്ട് നീക്കിവച്ചത്, 2026-27" },
      href: routes.personFunds("mla"), // go:18
    },
  ],
  profile: {
    declaration: [
      education,
      {
        id: "assets",
        label: declarationLabels.assets,
        value: { en: "₹1.9 Cr assets · ₹12 L liabilities", ml: "₹1.9 കോടി സ്വത്ത് · ₹12 ലക്ഷം ബാധ്യത" },
        caption: declarationLabels.assetsCaption,
      },
      {
        id: "criminal-cases",
        label: declarationLabels.criminalCases,
        value: { en: "2 pending · 0 convicted", ml: "2 നിലവിലുള്ളത് · 0 ശിക്ഷിക്കപ്പെട്ടത്" },
        caption: declarationLabels.criminalCasesCaption,
      },
    ],
    facts: profileFacts,
    source: {
      label: { en: "From the ECI Form 26 affidavit, 2026.", ml: "2026-ലെ ECI ഫോം 26 സത്യവാങ്മൂലത്തിൽ നിന്ന്." },
      href: routes.record("mla-form-26"), // go:20 (placeholder record id until 20 Source record exists)
    },
  },
  declaration: {
    intro: {
      en: "ECI Form 26 affidavit, filed for the 2026 Assembly election",
      ml: "2026 നിയമസഭാ തിരഞ്ഞെടുപ്പിന് നൽകിയ ECI ഫോം 26 സത്യവാങ്മൂലം",
    },
    personal: [
      { id: "full-name", label: { en: "Full name", ml: "പൂർണ്ണ നാമം" }, value: { en: "[Full name]", ml: "[പൂർണ്ണ നാമം]" } },
      { id: "father", label: { en: "Father’s name", ml: "അച്ഛന്റെ പേര്" }, value: { en: "[Name]", ml: "[പേര്]" } },
      { id: "mother", label: { en: "Mother’s name", ml: "അമ്മയുടെ പേര്" }, value: { en: "[Name]", ml: "[പേര്]" } },
      ...profileFacts, // Age, Occupation (same as the Profile block)
    ],
    education,
    assets: {
      facts: [
        { id: "movable", label: { en: "Movable assets", ml: "ജംഗമ സ്വത്ത്" }, value: { en: "₹62 L", ml: "₹62 ലക്ഷം" } },
        { id: "immovable", label: { en: "Immovable assets", ml: "സ്ഥാവര സ്വത്ത്" }, value: { en: "₹1.28 Cr", ml: "₹1.28 കോടി" } },
        { id: "liabilities", label: { en: "Liabilities", ml: "ബാധ്യത" }, value: { en: "₹12 L", ml: "₹12 ലക്ഷം" } },
      ],
      note: {
        en: "Self, spouse and dependants, as declared.",
        ml: "സ്വന്തം, ജീവിതപങ്കാളി, ആശ്രിതർ, പ്രഖ്യാപിച്ചതുപോലെ.",
      },
    },
    criminalCases: {
      // Both rows open the source record (go:20; placeholder ids until 20 Source record exists)
      rows: [
        {
          id: "case-1",
          label: { en: "Pending", ml: "നിലവിലുള്ളത്" },
          title: { en: "Case 1 · charges framed 2019", ml: "കേസ് 1 · 2019-ൽ കുറ്റം ചുമത്തി" },
          caption: { en: "Magistrate court, Ernakulam", ml: "മജിസ്ട്രേറ്റ് കോടതി, എറണാകുളം" },
          href: routes.record("mla-case-1"),
        },
        {
          id: "case-2",
          label: { en: "Pending", ml: "നിലവിലുള്ളത്" },
          title: { en: "Case 2 · charges framed 2022", ml: "കേസ് 2 · 2022-ൽ കുറ്റം ചുമത്തി" },
          caption: { en: "Magistrate court, Ernakulam", ml: "മജിസ്ട്രേറ്റ് കോടതി, എറണാകുളം" },
          href: routes.record("mla-case-2"),
        },
      ],
      note: {
        en: "As declared by the candidate. A pending case is not a conviction.",
        ml: "സ്ഥാനാർഥി പ്രഖ്യാപിച്ചതുപോലെ. നിലവിലുള്ള കേസ് ശിക്ഷയല്ല.",
      },
    },
  },
  activity: {
    title: { en: "In the Niyamasabha", ml: "നിയമസഭയിൽ" },
    link: { label: { en: "All 120 questions ›", ml: "എല്ലാ 120 ചോദ്യങ്ങളും ›" }, href: routes.personQuestions("mla") }, // go:22
    intro: {
      en: "16th Kerala Legislative Assembly, sessions 1 and 2 · from the Assembly’s published proceedings",
      ml: "16-ാം കേരള നിയമസഭ, 1, 2 സമ്മേളനങ്ങൾ · നിയമസഭ പ്രസിദ്ധീകരിച്ച നടപടിരേഖകളിൽ നിന്ന്",
    },
    // All four tiles open 22 (go:22)
    tiles: ([
      {
        id: "sittings",
        icon: "check",
        label: { en: "Sittings attended", ml: "പങ്കെടുത്ത സിറ്റിങ്ങുകൾ" },
        value: { en: "28 of 30", ml: "30-ൽ 28" },
        caption: { en: "93% attendance", ml: "93% ഹാജർ" },
      },
      {
        id: "asked",
        icon: "doc",
        label: { en: "Questions asked", ml: "ചോദിച്ച ചോദ്യങ്ങൾ" },
        value: { en: "120", ml: "120" },
        caption: { en: "32 starred · 88 unstarred", ml: "32 നക്ഷത്രചിഹ്നമുള്ളവ · 88 ഇല്ലാത്തവ" },
      },
      {
        id: "answered",
        icon: "check",
        label: { en: "Answered", ml: "മറുപടി ലഭിച്ചവ" },
        value: { en: "109", ml: "109" },
        caption: { en: "91% of questions asked", ml: "ചോദിച്ചതിന്റെ 91%" },
      },
      {
        id: "awaiting",
        icon: "clock",
        label: { en: "Awaiting answer", ml: "മറുപടി കാത്തിരിക്കുന്നവ" },
        value: { en: "11", ml: "11" },
        caption: { en: "still with the ministers", ml: "ഇപ്പോഴും മന്ത്രിമാരുടെ പക്കൽ" },
      },
    ] satisfies Omit<RecordTile, "href">[]).map((t) => ({ ...t, href: routes.personQuestions("mla") })),
    note: {
      en: "Starred questions get a spoken answer in the House; unstarred questions get a written answer. A minister does not ask questions, so for a minister this shows questions answered.",
      ml: "നക്ഷത്രചിഹ്നമുള്ള ചോദ്യങ്ങൾക്ക് സഭയിൽ നേരിട്ടും ഇല്ലാത്തവയ്ക്ക് രേഖാമൂലവും മറുപടി. മന്ത്രി ചോദ്യം ചോദിക്കാറില്ല; മന്ത്രിയാണെങ്കിൽ മറുപടി നൽകിയ ചോദ്യങ്ങൾ കാണിക്കും.",
    },
    questions: mlaQuestions,
    latestCount: 2,
    questionsPage: {
      intro: { en: "16th Kerala Legislative Assembly, sessions 1 and 2", ml: "16-ാം കേരള നിയമസഭ, 1, 2 സമ്മേളനങ്ങൾ" },
      tabs: {
        all: { en: "All 120", ml: "എല്ലാം 120" },
        answered: { en: "Answered 109", ml: "മറുപടി ലഭിച്ചവ 109" },
        awaiting: { en: "Awaiting 11", ml: "കാത്തിരിക്കുന്നവ 11" },
      },
      note: {
        en: "Each question links to the answer as published by the Kerala Legislative Assembly.",
        ml: "ഓരോ ചോദ്യവും കേരള നിയമസഭ പ്രസിദ്ധീകരിച്ച മറുപടിയിലേക്ക് നയിക്കുന്നു.",
      },
    },
  },
};

const mp: Person = {
  slug: "mp",
  initials: "MP",
  party: { short: { en: "INC" } },
  name: chainMp.name,
  eyebrow: { en: "MP · Ernakulam", ml: "എം.പി · എറണാകുളം" },
  role: { en: "Member of Parliament, Lok Sabha, Ernakulam", ml: "ലോക്സഭാംഗം, എറണാകുളം" },
  term: { en: "Term 2024 to 2029", ml: "കാലാവധി 2024 മുതൽ 2029 വരെ" },
  contact: {
    ...placeholderContact,
    note: {
      en: "Contact details as published by the Lok Sabha Secretariat.",
      ml: "ബന്ധപ്പെടാനുള്ള വിവരങ്ങൾ ലോക്സഭാ സെക്രട്ടേറിയറ്റ് പ്രസിദ്ധീകരിച്ചത്.",
    },
  },
  chain: [
    { ...chainMp, href: undefined }, // "You are here" — not a link
    {
      avatar: "7",
      label: { en: "Assembly", ml: "നിയമസഭ" },
      name: { en: "7 MLAs", ml: "7 എം.എൽ.എമാർ" },
      href: routes.browse(), // go:03
    },
  ],
  parents: [], // Kerala › Ernakulam › [MP name]
  records: [
    {
      id: "profile",
      icon: "user",
      label: recordLabels.profile,
      value: { en: "₹2.4 Cr", ml: "₹2.4 കോടി" },
      caption: recordLabels.profileCaption,
      href: routes.personDeclaration("mp"), // go:13
    },
    {
      id: "manifesto",
      icon: "ballot",
      label: recordLabels.manifesto,
      value: { en: "18", ml: "18" },
      caption: { en: "party promises for Ernakulam", ml: "എറണാകുളത്തിനുള്ള പാർട്ടി വാഗ്ദാനങ്ങൾ" },
      href: routes.manifesto("mp"), // go:14
    },
    {
      id: "funds",
      icon: "rupee",
      label: { en: "MP fund", ml: "എം.പി ഫണ്ട്" },
      value: { en: "₹12.5 Cr", ml: "₹12.5 കോടി" },
      caption: { en: "MP fund released so far", ml: "ഇതുവരെ വിട്ടുനൽകിയ എം.പി ഫണ്ട്" },
      href: routes.personFunds("mp"), // go:24 (MP fund, MPLADS)
    },
  ],
  profile: {
    declaration: [
      education,
      {
        id: "assets",
        label: declarationLabels.assets,
        value: { en: "₹2.4 Cr assets · ₹30 L liabilities", ml: "₹2.4 കോടി സ്വത്ത് · ₹30 ലക്ഷം ബാധ്യത" },
        caption: declarationLabels.assetsCaption,
      },
      {
        id: "criminal-cases",
        label: declarationLabels.criminalCases,
        value: { en: "0 pending · 0 convicted", ml: "0 നിലവിലുള്ളത് · 0 ശിക്ഷിക്കപ്പെട്ടത്" },
        caption: declarationLabels.criminalCasesCaption,
      },
    ],
    facts: profileFacts,
    source: {
      label: {
        en: "From the ECI Form 26 affidavit, Lok Sabha election 2024.",
        ml: "2024 ലോക്സഭാ തിരഞ്ഞെടുപ്പിലെ ECI ഫോം 26 സത്യവാങ്മൂലത്തിൽ നിന്ന്.",
      },
      href: routes.record("mp-form-26"), // go:20 (placeholder record id until 20 Source record exists)
    },
  },
  // No Activity slot: Lok Sabha activity is Phase 2 (Developer guide)
};

const mayor: Person = {
  slug: "mayor",
  initials: "MY",
  party: { short: { en: "CPI(M)" } },
  name: chainMayor.name,
  eyebrow: { en: "Mayor · Kochi Corporation", ml: "മേയർ · കൊച്ചി കോർപ്പറേഷൻ" },
  role: {
    en: "Councillor, elected mayor by the corporation council",
    ml: "കോർപ്പറേഷൻ കൗൺസിൽ മേയറായി തിരഞ്ഞെടുത്ത കൗൺസിലർ",
  },
  term: { en: "Term 2025 to 2030", ml: "കാലാവധി 2025 മുതൽ 2030 വരെ" },
  contact: {
    ...placeholderContact,
    note: {
      en: "Contact details as published by Kochi Corporation.",
      ml: "ബന്ധപ്പെടാനുള്ള വിവരങ്ങൾ കൊച്ചി കോർപ്പറേഷൻ പ്രസിദ്ധീകരിച്ചത്.",
    },
  },
  chain: [
    chainMp, // MP, go:09
    chainMayor, // "You are here" — not a link
    { ...chainKochiWards, href: routes.place(kochi.slug), current: undefined }, // go:06 (a plain pill on 06 itself)
  ],
  parents: [{ name: kochi.name, href: routes.place(kochi.slug) }], // go:06
  records: [
    {
      id: "profile",
      icon: "user",
      label: recordLabels.profile,
      value: { en: "₹64 L", ml: "₹64 ലക്ഷം" },
      caption: recordLabels.profileCaption,
      href: routes.personDeclaration("mayor"), // go:13
    },
    {
      id: "manifesto",
      icon: "ballot",
      label: recordLabels.manifesto,
      value: { en: "24", ml: "24" },
      caption: { en: "front promises for Kochi Corporation", ml: "കൊച്ചി കോർപ്പറേഷനുള്ള മുന്നണി വാഗ്ദാനങ്ങൾ" },
      href: routes.manifesto("mayor"), // go:14
    },
    {
      // Tile state "belongs to the body": the corporation's figure, linking to the corporation page (Developer guide)
      id: "funds",
      icon: "rupee",
      label: { en: "Funds and debt", ml: "ഫണ്ടും കടവും" },
      value: kochiLoans.value,
      caption: { en: "loans outstanding, Kochi Corporation", ml: "തിരിച്ചടയ്ക്കാനുള്ള വായ്പ, കൊച്ചി കോർപ്പറേഷൻ" },
      href: routes.place(kochi.slug), // go:06
    },
  ],
  roleNote: {
    en: "Funds and debt belong to Kochi Corporation, which the mayor heads.",
    ml: "ഫണ്ടും കടവും മേയർ നയിക്കുന്ന കൊച്ചി കോർപ്പറേഷന്റേതാണ്.",
  },
  profile: {
    declaration: [
      education,
      {
        id: "assets",
        label: declarationLabels.assets,
        value: { en: "₹64 L assets · ₹5 L liabilities", ml: "₹64 ലക്ഷം സ്വത്ത് · ₹5 ലക്ഷം ബാധ്യത" },
        caption: declarationLabels.assetsCaption,
      },
      {
        id: "criminal-cases",
        label: declarationLabels.criminalCases,
        value: { en: "0 pending · 0 convicted", ml: "0 നിലവിലുള്ളത് · 0 ശിക്ഷിക്കപ്പെട്ടത്" },
        caption: declarationLabels.criminalCasesCaption,
      },
    ],
    facts: profileFacts,
    source: {
      label: secDeclaration2025,
      href: routes.record("mayor-sec-2025"), // go:20 (placeholder record id until 20 Source record exists)
    },
  },
};

const chairperson: Person = {
  slug: "chairperson",
  initials: "CH",
  party: { short: { en: "BJP" } },
  name: chainChairperson.name,
  eyebrow: { en: "Chairperson · Kalamassery Municipality", ml: "ചെയർപേഴ്സൺ · കളമശ്ശേരി നഗരസഭ" },
  role: {
    en: "Councillor, Ward 5 · elected chairperson by the council",
    ml: "കൗൺസിലർ, വാർഡ് 5 · കൗൺസിൽ ചെയർപേഴ്സണായി തിരഞ്ഞെടുത്തു",
  },
  term: { en: "Term 2025 to 2030", ml: "കാലാവധി 2025 മുതൽ 2030 വരെ" },
  contact: {
    ...placeholderContact,
    note: {
      en: "Contact details as published by Kalamassery Municipality.",
      ml: "ബന്ധപ്പെടാനുള്ള വിവരങ്ങൾ കളമശ്ശേരി നഗരസഭ പ്രസിദ്ധീകരിച്ചത്.",
    },
  },
  chain: [
    chainMp, // MP, go:09
    { ...chainMla, href: routes.person("mla") }, // MLA, go:08
    chainChairperson, // "You are here" — not a link
    { ...chainMunicipalityWards, href: routes.place(kalamasseryMunicipality.slug) }, // go:05 (on 05 itself it jumps to its Wards block)
  ],
  parents: [
    { name: kalamassery.name, href: routes.place(kalamassery.slug) }, // go:04
    { name: kalamasseryMunicipality.name, href: routes.place(kalamasseryMunicipality.slug) }, // go:05
  ],
  // No records row: only Profile applies to a chairperson; the municipality page holds its funds and debt (Developer guide)
  profile: {
    declaration: [
      education,
      {
        id: "assets",
        label: declarationLabels.assets,
        value: { en: "₹52 L assets · ₹9 L liabilities", ml: "₹52 ലക്ഷം സ്വത്ത് · ₹9 ലക്ഷം ബാധ്യത" },
        caption: declarationLabels.assetsCaption,
      },
      {
        id: "criminal-cases",
        label: declarationLabels.criminalCases,
        value: { en: "0 pending · 0 convicted", ml: "0 നിലവിലുള്ളത് · 0 ശിക്ഷിക്കപ്പെട്ടത്" },
        caption: declarationLabels.criminalCasesCaption,
      },
    ],
    facts: profileFacts,
    source: {
      label: secDeclaration2025,
      href: routes.record("chairperson-sec-2025"), // go:20 (placeholder record id until 20 Source record exists)
    },
  },
};

const councillor: Person = {
  slug: "councillor",
  initials: "WC",
  party: { short: { en: "IND" }, status: "independent" },
  name: ward12.chain[3].name,
  eyebrow: { en: "Councillor · Ward 12", ml: "കൗൺസിലർ · വാർഡ് 12" },
  role: { en: "Ward 12, Kalamassery Municipality", ml: "വാർഡ് 12, കളമശ്ശേരി നഗരസഭ" },
  term: { en: "Term 2025 to 2030", ml: "കാലാവധി 2025 മുതൽ 2030 വരെ" },
  contact: {
    ...placeholderContact,
    note: {
      en: "Contact details as published by Kalamassery Municipality.",
      ml: "ബന്ധപ്പെടാനുള്ള വിവരങ്ങൾ കളമശ്ശേരി നഗരസഭ പ്രസിദ്ധീകരിച്ചത്.",
    },
  },
  // Same chain as 07 Ward: MP (go:09), MLA (go:08), Chairperson (go:11), Councillor ("You are here")
  chain: ward12.chain,
  parents: [...ward12.parents, { name: ward12.name, href: routes.ward(ward12.slug) }], // go:04, go:05, go:07
  // No records row: only Profile applies to a ward councillor (Developer guide)
  profile: {
    declaration: [
      education,
      {
        id: "assets",
        label: declarationLabels.assets,
        value: { en: "₹38 L assets · ₹6 L liabilities", ml: "₹38 ലക്ഷം സ്വത്ത് · ₹6 ലക്ഷം ബാധ്യത" },
        caption: declarationLabels.assetsCaption,
      },
      {
        id: "criminal-cases",
        label: declarationLabels.criminalCases,
        value: { en: "0 pending · 0 convicted", ml: "0 നിലവിലുള്ളത് · 0 ശിക്ഷിക്കപ്പെട്ടത്" },
        caption: declarationLabels.criminalCasesCaption,
      },
    ],
    facts: profileFacts,
    source: {
      label: secDeclaration2025,
      href: routes.record("councillor-sec-2025"), // go:20 (placeholder record id until 20 Source record exists)
    },
  },
};

const people: Person[] = [mla, mp, mayor, chairperson, councillor];

export function getPerson(slug: string): Person | undefined {
  return people.find((p) => p.slug === slug);
}
