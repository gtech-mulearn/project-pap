import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import type { PartyRef } from "@/data/parties";
import type { TileIconName } from "@/components/ui/TileIcon";
import { home } from "@/data/home";
import { assemblyConstituencies, browseCopy, lokSabha } from "@/data/browse";

/**
 * Places under /places/[slug]:
 * - 04 Assembly constituency (Figma 194:6369 / 194:6838 / 194:6613 / 194:7082): Kalamassery.
 * - Lok Sabha constituency on the 04 template (Developer guide, T4 "Place"; not drawn in Figma): Ernakulam.
 * - 05 Municipality (Figma 194:7307 / 194:7586 / 194:7456 / 194:7735): Kalamassery Municipality.
 * - 06 Corporation (Figma 194:7865 / 194:8070 / 194:7978 / 194:8181): Kochi Corporation.
 * - 23 Grama panchayat (Figma 213:4454 / 213:4595 / 213:4736 / 213:4858): Kunnukara.
 * Wards under /wards/[slug]:
 * - 07 Ward (Figma 194:8273 / 194:8544 / 194:8418 / 194:8689): Ward 12, Kalamassery Municipality.
 * Mock data copied from the Figma frames; names in [brackets] are Figma placeholders.
 * Only the places drawn in Figma have data — other slugs return 404.
 */

type ChainEntry = {
  avatar: string;
  /** Portrait URL (API person.photo); the mock data has none, so its pills keep the avatar text. */
  photo?: string | null;
  party?: PartyRef;
  label: Localized;
  name: Localized;
  href?: string;
  current?: boolean;
};

type Person = {
  href: string;
  initials: string;
  /** Portrait URL (API person.photo); the mock data has none, so its rows keep the initials. */
  photo?: string | null;
  party: PartyRef;
  /** The party awaits a check: the "?" mark follows the party tag. */
  partyAwaiting?: boolean;
  label: Localized;
  name: Localized;
  role: Localized;
};

/** `awaiting`: the name awaits a check (the "?" mark). */
type LocalBody = { id: string; icon: TileIconName; title: Localized; caption: Localized; href: string; awaiting?: boolean };

/** Fields shared by the 04 template's screens: assembly constituency and Lok Sabha constituency. */
export type PlaceBase = {
  slug: string;
  name: Localized;
  /** The name awaits a check (the "?" mark beside the title). */
  nameAwaiting?: boolean;
  hero: { eyebrow: Localized; summary: Localized; facts: Localized[] };
  chain: ChainEntry[];
  peopleTitle: Localized;
  people: Person[];
  localBodiesTitle: Localized;
  localBodies: LocalBody[];
  /** Missing when the seat has no holder: the projects open on the holder's V6 Projects tab. */
  projects?: { icon: TileIconName; title: Localized; caption: Localized; href: string };
};

/** A local body screen: 05 Municipality, 06 Corporation and 23 Grama panchayat share this shape and view. */
export type LocalBodyPlace = {
  slug: string;
  name: Localized;
  /** The name awaits a check (the "?" mark beside the title). */
  nameAwaiting?: boolean;
  header: { eyebrow: Localized; summary: Localized };
  chain: ChainEntry[];
  /** Breadcrumb item between the district and this page (05: the assembly constituency, go:04). 06 has none. */
  parent?: { name: Localized; href: string };
  peopleTitle: Localized;
  people: Person[];
  /** Caption under the person row. */
  peopleNote: Localized;
  /** "Wards" block (05). 06 has none. */
  wards?: { title: Localized; rows: LocalBody[] };
  funds: {
    title: Localized;
    /** Head link (05 "Funds and debt ›", go:19). 06 has none. */
    link?: { label: Localized; href: string };
    rows: { id: string; label: Localized; value: Localized; awaitingVerification?: boolean }[];
  };
};

/** 04 Assembly constituency. */
export type AssemblyConstituency = PlaceBase;

/** Lok Sabha constituency (04 template, plain hero). */
export type LokSabhaPlace = PlaceBase & {
  /**
   * With a past election chosen (`?election=`): a note on each section whose data is from that election (`chain`,
   * `localBodies`), and on "Who represents" (`people`) while it still shows today's MP.
   */
  notices?: { chain?: Localized; people?: Localized; localBodies?: Localized };
};

export type Place =
  | { kind: "assembly"; place: AssemblyConstituency }
  | { kind: "lok-sabha"; place: LokSabhaPlace }
  | { kind: "municipality"; place: LocalBodyPlace }
  | { kind: "corporation"; place: LocalBodyPlace }
  | { kind: "panchayat"; place: LocalBodyPlace };

/** Copy shared by every place screen. */
export const placeCopy = {
  chainLabel: { en: "In charge here", ml: "ഇവിടെ ചുമതലയുള്ളവർ" },
  crumbs: {
    kerala: { en: "Keralam", ml: "കേരളം" },
    district: { en: "Ernakulam", ml: "എറണാകുളം" },
  },
  /** Anchor of the "Local bodies" block; the chain's local-bodies pill (go:04, this screen) jumps here. */
  localBodiesAnchor: "local-bodies",
  /** Anchor of the "Wards" block; the chain's wards pill (go:05, this screen) jumps here. */
  wardsAnchor: "wards",
  /** Hidden text after a figure marked with the Verify mark (the footer explains the mark in the same words). */
  awaitingVerification: { en: "awaiting independent verification", ml: "സ്വതന്ത്ര പരിശോധന കാത്തിരിക്കുന്ന കണക്ക്" },
  /** Hero photo: Figma reuses the Fort Kochi photo from 01 Home, with the same credit. */
  photo: {
    src: "/assets/images/ernakulam-fishing-nets.jpg",
    alt: home.pilotCard.photoAlt,
    credit: home.pilotCard.photoCredit,
  },
} satisfies Record<string, unknown>;

const municipality: Localized = { en: "Municipality", ml: "നഗരസഭ" };
const gramaPanchayat: Localized = { en: "Grama panchayat", ml: "ഗ്രാമപഞ്ചായത്ത്" };

const kalamassery: AssemblyConstituency = {
  slug: "kalamassery",
  name: { en: "Kalamassery", ml: "കളമശ്ശേരി" },
  hero: {
    eyebrow: { en: "Assembly constituency", ml: "നിയമസഭാ മണ്ഡലം" },
    summary: {
      en: "Ernakulam district · one of seven in Ernakulam Lok Sabha constituency",
      ml: "എറണാകുളം ജില്ല · എറണാകുളം ലോക്സഭാ മണ്ഡലത്തിലെ ഏഴിൽ ഒന്ന്",
    },
    facts: [
      { en: "2 municipalities", ml: "2 നഗരസഭകൾ" },
      { en: "4 grama panchayats", ml: "4 ഗ്രാമപഞ്ചായത്തുകൾ" },
    ],
  },
  chain: [
    {
      avatar: "MP",
      party: { short: { en: "INC" } },
      label: { en: "Lok Sabha · Ernakulam", ml: "ലോക്സഭ · എറണാകുളം" },
      name: { en: "[MP name]", ml: "[എം.പിയുടെ പേര്]" },
      href: routes.person("mp"), // go:09
    },
    {
      avatar: "ML",
      party: { short: { en: "IUML" } },
      label: { en: "Assembly · Kalamassery", ml: "നിയമസഭ · കളമശ്ശേരി" },
      name: { en: "[MLA name]", ml: "[എം.എൽ.എയുടെ പേര്]" },
      // "You are here" — not a link
    },
    {
      avatar: "6",
      label: { en: "Local bodies", ml: "തദ്ദേശ സ്ഥാപനങ്ങൾ" },
      name: { en: "6 local bodies", ml: "6 തദ്ദേശ സ്ഥാപനങ്ങൾ" },
      href: `#${placeCopy.localBodiesAnchor}`, // go:04 (this screen) → the Local bodies block
    },
  ],
  peopleTitle: { en: "Who represents Kalamassery", ml: "കളമശ്ശേരിയെ ആര് പ്രതിനിധീകരിക്കുന്നു" },
  people: [
    {
      href: routes.person("mla"), // go:08
      initials: "ML",
      party: { short: { en: "IUML" } },
      label: { en: "Assembly", ml: "നിയമസഭ" },
      name: { en: "[MLA name]", ml: "[എം.എൽ.എയുടെ പേര്]" },
      role: { en: "MLA, Kalamassery", ml: "എം.എൽ.എ, കളമശ്ശേരി" },
    },
    {
      href: routes.person("mp"), // go:09
      initials: "MP",
      party: { short: { en: "INC" } },
      label: { en: "Lok Sabha", ml: "ലോക്സഭ" },
      name: { en: "[MP name]", ml: "[എം.പിയുടെ പേര്]" },
      role: { en: "MP, Ernakulam", ml: "എം.പി, എറണാകുളം" },
    },
  ],
  localBodiesTitle: { en: "Local bodies", ml: "തദ്ദേശ സ്ഥാപനങ്ങൾ" },
  localBodies: [
    // go:05 (Municipality)
    { id: "kalamassery-municipality", title: { en: "Kalamassery Municipality", ml: "കളമശ്ശേരി നഗരസഭ" }, caption: municipality },
    { id: "eloor-municipality", title: { en: "Eloor Municipality", ml: "ഏലൂർ നഗരസഭ" }, caption: municipality },
    // go:23 (Grama panchayat)
    { id: "alangad", title: { en: "Alangad", ml: "ആലങ്ങാട്" }, caption: gramaPanchayat },
    { id: "kadungalloor", title: { en: "Kadungalloor", ml: "കടുങ്ങല്ലൂർ" }, caption: gramaPanchayat },
    { id: "karumalloor", title: { en: "Karumalloor", ml: "കരുമാല്ലൂർ" }, caption: gramaPanchayat },
    { id: "kunnukara", title: { en: "Kunnukara", ml: "കുന്നുകര" }, caption: gramaPanchayat },
  ].map((b) => ({ ...b, icon: "building" as const, href: routes.place(b.id) })),
  projects: {
    icon: "building", // as drawn in Figma
    title: { en: "Projects in Kalamassery", ml: "കളമശ്ശേരിയിലെ പദ്ധതികൾ" },
    caption: { en: "MLA and MP works, by fund", ml: "എം.എൽ.എ, എം.പി പ്രവൃത്തികൾ, ഫണ്ട് തിരിച്ച്" },
    href: routes.projectsIn("kalamassery"), // go:16
  },
};

/**
 * Ernakulam Lok Sabha constituency, on the 04 template (Developer guide: T4 "Place" serves assembly constituency and
 * Lok Sabha). Not drawn in Figma, so every value is read from existing data: the 03 Lok Sabha row (name, caption),
 * 03's block titles, the MP from 04, and 03's assembly rows. Slug "ernakulam-lok-sabha": "ernakulam" is the
 * Ernakulam assembly constituency on 03.
 */
const mlaCount = assemblyConstituencies.length;
const ernakulamLokSabha: AssemblyConstituency = {
  slug: "ernakulam-lok-sabha",
  name: lokSabha.title,
  hero: {
    eyebrow: browseCopy.blocks.lokSabha,
    summary: {
      en: `${browseCopy.title.en} · ${mlaCount} assembly constituencies`,
      ml: `${browseCopy.title.ml} · ${mlaCount} നിയമസഭാ മണ്ഡലങ്ങൾ`,
    },
    facts: [],
  },
  // Same pills as 09 MP's chain (people.ts imports this file, so it cannot be read from there)
  chain: [
    { ...kalamassery.chain[0], href: undefined }, // MP — "You are here", not a link
    {
      avatar: String(mlaCount),
      label: kalamassery.people[0].label, // "Assembly"
      name: { en: `${mlaCount} MLAs`, ml: `${mlaCount} എം.എൽ.എമാർ` },
      href: `#${placeCopy.localBodiesAnchor}`, // this screen → the Assembly constituencies block
    },
  ],
  peopleTitle: { en: "Who represents Ernakulam", ml: "എറണാകുളത്തെ ആര് പ്രതിനിധീകരിക്കുന്നു" },
  people: [kalamassery.people[1]], // MP, go:09
  localBodiesTitle: browseCopy.blocks.assembly,
  localBodies: assemblyConstituencies, // the same rows and links as on 03
  projects: {
    icon: "rupee",
    title: { en: "MP fund (MPLADS) and its projects", ml: "എം.പി ഫണ്ട് (എം.പി.ലാഡ്സ്), പദ്ധതികൾ" },
    caption: kalamassery.people[1].role, // "MP, Ernakulam"
    // Projects are stored once, against the assembly constituency: link the MP fund (24), not a repeated list
    href: routes.personFunds("mp"),
  },
};

const kalamasseryMunicipality: LocalBodyPlace = {
  slug: "kalamassery-municipality",
  name: { en: "Kalamassery Municipality", ml: "കളമശ്ശേരി നഗരസഭ" },
  header: {
    eyebrow: municipality,
    summary: {
      en: "Council term 2025 to 2030 · 42 wards · in Kalamassery assembly constituency",
      ml: "കൗൺസിൽ കാലാവധി 2025 മുതൽ 2030 വരെ · 42 വാർഡുകൾ · കളമശ്ശേരി നിയമസഭാ മണ്ഡലത്തിൽ",
    },
  },
  chain: [
    kalamassery.chain[0], // MP, go:09
    { ...kalamassery.chain[1], href: routes.person("mla") }, // MLA, go:08 (a link here)
    {
      avatar: "CH",
      party: { short: { en: "BJP" } },
      label: { en: "Municipality · Kalamassery", ml: "നഗരസഭ · കളമശ്ശേരി" },
      name: { en: "[Chairperson name]", ml: "[ചെയർപേഴ്സന്റെ പേര്]" },
      // "You are here" — not a link
    },
    {
      avatar: "42",
      label: { en: "Wards", ml: "വാർഡുകൾ" },
      name: { en: "42 councillors", ml: "42 കൗൺസിലർമാർ" },
      href: `#${placeCopy.wardsAnchor}`, // go:05 (this screen) → the Wards block
    },
  ],
  parent: { name: kalamassery.name, href: routes.place(kalamassery.slug) }, // go:04
  peopleTitle: { en: "Who heads the municipality", ml: "നഗരസഭയെ നയിക്കുന്നത്" },
  people: [
    {
      href: routes.person("chairperson"), // go:11
      initials: "CH",
      party: { short: { en: "BJP" } },
      label: municipality,
      name: { en: "[Chairperson name]", ml: "[ചെയർപേഴ്സന്റെ പേര്]" },
      role: { en: "Chairperson, Kalamassery Municipality", ml: "ചെയർപേഴ്സൺ, കളമശ്ശേരി നഗരസഭ" },
    },
  ],
  peopleNote: {
    en: "Funds are allocated through the State Finance Commission. Local body projects are not shown in this phase.",
    ml: "ഫണ്ട് സംസ്ഥാന ധനകാര്യ കമ്മീഷൻ വഴി അനുവദിക്കുന്നു. പ്രാദേശിക സ്ഥാപനങ്ങളുടെ പദ്ധതികൾ ഈ ഘട്ടത്തിൽ കാണിക്കുന്നില്ല.",
  },
  wards: {
    title: { en: "Wards", ml: "വാർഡുകൾ" },
    rows: [
    {
      id: "ward-12",
      icon: "pin",
      title: { en: "Ward 12", ml: "വാർഡ് 12" },
      caption: { en: "Councillor: [Councillor name]", ml: "കൗൺസിലർ: [കൗൺസിലറുടെ പേര്]" },
      href: routes.ward("ward-12"), // go:07
    },
    {
      id: "all-wards",
      icon: "pin",
      title: { en: "All 42 wards", ml: "എല്ലാ 42 വാർഡുകളും" },
      caption: { en: "Find your ward by name or number", ml: "പേരോ നമ്പറോ വഴി വാർഡ് കണ്ടെത്തുക" },
      href: routes.search, // go:02 — empty Search, which offers the search field
    },
    ],
  },
  funds: {
    title: { en: "Funds and debt, 2026-27", ml: "ഫണ്ടും കടവും, 2026-27" },
    link: {
      label: { en: "Funds and debt ›", ml: "ഫണ്ടും കടവും ›" },
      href: routes.placeFunds("kalamassery-municipality"), // go:19
    },
    rows: [
      {
        id: "plan-fund",
        label: { en: "Plan fund (development fund)", ml: "പദ്ധതി ഫണ്ട് (വികസന ഫണ്ട്)" },
        value: { en: "₹6.2 Cr released", ml: "₹6.2 കോടി വിട്ടുനൽകി" },
      },
      {
        id: "loans",
        label: { en: "Loans outstanding", ml: "തിരിച്ചടയ്ക്കാനുള്ള വായ്പ" },
        value: { en: "₹1.2 Cr", ml: "₹1.2 കോടി" },
        awaitingVerification: true,
      },
    ],
  },
};

const kochiCorporation: LocalBodyPlace = {
  slug: "kochi-corporation",
  name: { en: "Kochi Corporation", ml: "കൊച്ചി കോർപ്പറേഷൻ" },
  header: {
    eyebrow: { en: "Municipal corporation", ml: "മുനിസിപ്പൽ കോർപ്പറേഷൻ" },
    summary: { en: "Council term 2025 to 2030 · 76 wards", ml: "കൗൺസിൽ കാലാവധി 2025 മുതൽ 2030 വരെ · 76 വാർഡുകൾ" },
  },
  chain: [
    kalamassery.chain[0], // MP, go:09 (no MLA: the corporation spans several assembly constituencies)
    {
      avatar: "MY",
      party: { short: { en: "CPI(M)" } },
      label: { en: "Corporation · Kochi", ml: "കോർപ്പറേഷൻ · കൊച്ചി" },
      name: { en: "[Mayor name]", ml: "[മേയറുടെ പേര്]" },
      // "You are here" — not a link
    },
    {
      avatar: "76",
      label: { en: "Wards", ml: "വാർഡുകൾ" },
      name: { en: "76 councillors", ml: "76 കൗൺസിലർമാർ" },
      // Figma go:06 is this screen and there is no Wards block here: a plain, non-link pill
      current: false,
    },
  ],
  peopleTitle: { en: "Who heads the corporation", ml: "കോർപ്പറേഷനെ നയിക്കുന്നത്" },
  people: [
    {
      href: routes.person("mayor"), // go:10
      initials: "MY",
      party: { short: { en: "CPI(M)" } },
      label: { en: "Corporation", ml: "കോർപ്പറേഷൻ" },
      name: { en: "[Mayor name]", ml: "[മേയറുടെ പേര്]" },
      role: { en: "Mayor, Kochi Corporation", ml: "മേയർ, കൊച്ചി കോർപ്പറേഷൻ" },
    },
  ],
  peopleNote: kalamasseryMunicipality.peopleNote,
  funds: {
    title: kalamasseryMunicipality.funds.title,
    rows: [
      {
        id: "plan-fund",
        label: kalamasseryMunicipality.funds.rows[0].label,
        value: { en: "₹96 Cr released", ml: "₹96 കോടി വിട്ടുനൽകി" },
      },
      {
        id: "loans",
        label: kalamasseryMunicipality.funds.rows[1].label,
        value: { en: "₹38 Cr", ml: "₹38 കോടി" },
        awaitingVerification: true,
      },
    ],
  },
};

const kunnukara: LocalBodyPlace = {
  slug: "kunnukara",
  name: { en: "Kunnukara Grama Panchayat", ml: "കുന്നുകര ഗ്രാമപഞ്ചായത്ത്" },
  header: {
    eyebrow: gramaPanchayat,
    summary: {
      en: "Panchayat committee term 2025 to 2030 · 15 wards · in Kalamassery assembly constituency",
      ml: "ഭരണസമിതി കാലാവധി 2025 മുതൽ 2030 വരെ · 15 വാർഡുകൾ · കളമശ്ശേരി നിയമസഭാ മണ്ഡലത്തിൽ",
    },
  },
  chain: [
    kalamasseryMunicipality.chain[0], // MP, go:09
    kalamasseryMunicipality.chain[1], // MLA, go:08 (a link)
    {
      avatar: "PR",
      party: { short: { en: "BJP" } },
      label: { en: "Grama panchayat · Kunnukara", ml: "ഗ്രാമപഞ്ചായത്ത് · കുന്നുകര" },
      name: { en: "[President name]", ml: "[പ്രസിഡന്റിന്റെ പേര്]" },
      // "You are here" — not a link
    },
    {
      avatar: "15",
      label: { en: "Wards", ml: "വാർഡുകൾ" },
      name: { en: "15 members", ml: "15 അംഗങ്ങൾ" },
      // Figma names this go:05 (copied from 05, where it meant "this screen") → the Wards block, as on 05
      href: `#${placeCopy.wardsAnchor}`,
    },
  ],
  parent: { name: kalamassery.name, href: routes.place(kalamassery.slug) }, // go:04
  peopleTitle: { en: "Who heads the panchayat", ml: "പഞ്ചായത്തിനെ നയിക്കുന്നത്" },
  people: [
    {
      // Figma go:11 is the local-body head screen; a separate president, not Kalamassery's chairperson
      href: routes.person("president"),
      initials: "PR",
      party: { short: { en: "BJP" } },
      label: gramaPanchayat,
      name: { en: "[President name]", ml: "[പ്രസിഡന്റിന്റെ പേര്]" },
      role: { en: "President, Kunnukara Grama Panchayat", ml: "പ്രസിഡന്റ്, കുന്നുകര ഗ്രാമപഞ്ചായത്ത്" },
    },
  ],
  peopleNote: kalamasseryMunicipality.peopleNote,
  wards: {
    title: { en: "Wards", ml: "വാർഡുകൾ" },
    rows: [
      {
        // Figma go:07; Kunnukara's own Ward 12, not Kalamassery Municipality's (/wards/ward-12). No data yet → 404
        id: "kunnukara-ward-12",
        icon: "pin",
        title: { en: "Ward 12", ml: "വാർഡ് 12" },
        caption: { en: "Member: [Member name]", ml: "അംഗം: [അംഗത്തിന്റെ പേര്]" },
        href: routes.ward("kunnukara-ward-12"),
      },
      {
        id: "all-wards",
        icon: "pin",
        title: { en: "All 15 wards", ml: "എല്ലാ 15 വാർഡുകളും" },
        caption: { en: "Find your ward by name or number", ml: "പേരോ നമ്പറോ വഴി വാർഡ് കണ്ടെത്തുക" },
        href: routes.search, // go:02 — empty Search, as on 05
      },
    ],
  },
  funds: {
    title: kalamasseryMunicipality.funds.title,
    link: { label: { en: "Funds and debt ›", ml: "ഫണ്ടും കടവും ›" }, href: routes.placeFunds("kunnukara") }, // go:19
    rows: [
      {
        id: "plan-fund",
        label: kalamasseryMunicipality.funds.rows[0].label,
        value: { en: "₹2.1 Cr released", ml: "₹2.1 കോടി വിട്ടുനൽകി" },
      },
      {
        id: "loans",
        label: kalamasseryMunicipality.funds.rows[1].label,
        value: { en: "₹30 L", ml: "₹30 ലക്ഷം" },
        awaitingVerification: true,
      },
    ],
  },
};

const places: Record<string, Place> = {
  [kalamassery.slug]: { kind: "assembly", place: kalamassery },
  [ernakulamLokSabha.slug]: { kind: "lok-sabha", place: ernakulamLokSabha },
  [kalamasseryMunicipality.slug]: { kind: "municipality", place: kalamasseryMunicipality },
  [kochiCorporation.slug]: { kind: "corporation", place: kochiCorporation },
  [kunnukara.slug]: { kind: "panchayat", place: kunnukara },
};

export function getPlace(slug: string): Place | undefined {
  return Object.hasOwn(places, slug) ? places[slug] : undefined;
}

/** 07 Ward: one ward of a local body (route /wards/[slug]). */
export type Ward = {
  slug: string;
  name: Localized;
  /** The name awaits a check (the "?" mark beside the title). */
  nameAwaiting?: boolean;
  header: { eyebrow: Localized; summary: Localized };
  chain: ChainEntry[];
  /** Breadcrumb items between the district and this page (constituency go:04, local body go:05). */
  parents: { name: Localized; href: string }[];
  peopleTitle: Localized;
  /** Body line under the Head. */
  peopleIntro: Localized;
  /** Ward councillor → MP, in Figma order. */
  people: Person[];
};

const [chainMp, chainMla, chainChairperson] = kalamasseryMunicipality.chain;
const [mla, mp] = kalamassery.people;
const [chairperson] = kalamasseryMunicipality.people;

const ward12: Ward = {
  slug: "ward-12",
  name: { en: "Ward 12", ml: "വാർഡ് 12" },
  header: {
    eyebrow: { en: "Ward", ml: "വാർഡ്" },
    summary: {
      en: "Kalamassery Municipality · Kalamassery assembly constituency · Ernakulam Lok Sabha constituency",
      // No-break spaces keep "നിയമസഭാ മണ്ഡലം" and "ലോക്സഭാ മണ്ഡലം" together, so the phone card wraps to the same three
      // lines as Figma (Chrome draws Malayalam narrower, and would otherwise fit "നിയമസഭാ" on line 1 and use two lines).
      ml: "കളമശ്ശേരി നഗരസഭ · കളമശ്ശേരി നിയമസഭാ\u00a0മണ്ഡലം · എറണാകുളം ലോക്സഭാ\u00a0മണ്ഡലം",
    },
  },
  chain: [
    chainMp, // go:09
    chainMla, // go:08
    { ...chainChairperson, href: routes.person("chairperson") }, // go:11 (a link here)
    {
      avatar: "WC",
      party: { short: { en: "IND" }, status: "independent" },
      label: { en: "Ward 12", ml: "വാർഡ് 12" },
      name: { en: "[Councillor name]", ml: "[കൗൺസിലറുടെ പേര്]" },
      // "You are here" — not a link
    },
  ],
  parents: [
    { name: kalamassery.name, href: routes.place(kalamassery.slug) }, // go:04
    { name: kalamasseryMunicipality.name, href: routes.place(kalamasseryMunicipality.slug) }, // go:05
  ],
  peopleTitle: { en: "Who represents Ward 12", ml: "വാർഡ് 12-നെ ആര് പ്രതിനിധീകരിക്കുന്നു" },
  peopleIntro: { en: "From your ward up to Parliament.", ml: "നിങ്ങളുടെ വാർഡ് മുതൽ പാർലമെന്റ് വരെ." },
  people: [
    {
      href: routes.person("councillor"), // go:12
      initials: "WC",
      party: { short: { en: "IND" }, status: "independent" },
      label: { en: "Ward", ml: "വാർഡ്" },
      name: { en: "[Councillor name]", ml: "[കൗൺസിലറുടെ പേര്]" },
      role: { en: "Councillor, Ward 12", ml: "കൗൺസിലർ, വാർഡ് 12" },
    },
    chairperson, // go:11
    mla, // go:08
    mp, // go:09
  ],
};

const wards: Record<string, Ward> = { [ward12.slug]: ward12 };

export function getWard(slug: string): Ward | undefined {
  return Object.hasOwn(wards, slug) ? wards[slug] : undefined;
}
