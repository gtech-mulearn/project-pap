import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import type { TileIconName } from "@/components/ui/TileIcon";

/**
 * 03 Browse by place: Ernakulam district (Figma 194:5659 / 194:6014 / 194:5846 / 194:6201).
 * Mock data copied from the Figma frames; names in [brackets] are Figma placeholders.
 */

export type GlanceStat = { id: string; icon: TileIconName; label: Localized; value: Localized; caption: Localized };

export type PlaceLink = { id: string; icon: TileIconName; title: Localized; caption: Localized; href: string };

const assemblyCaption: Localized = { en: "Assembly constituency", ml: "നിയമസഭാ മണ്ഡലം" };

export const browseCopy = {
  /** Desktop nav link text, also the page <title>. */
  pageName: { en: "Browse by place", ml: "സ്ഥലം വഴി കണ്ടെത്തുക" },
  /** Phone header title (shorter in the ML frame). */
  phoneTitle: { en: "Browse by place", ml: "സ്ഥലം വഴി" },
  crumbs: {
    kerala: { en: "Kerala", ml: "കേരളം" },
    district: { en: "Ernakulam", ml: "എറണാകുളം" },
  },
  eyebrow: { en: "Kerala › Ernakulam", ml: "കേരളം › എറണാകുളം" },
  title: { en: "Ernakulam district", ml: "എറണാകുളം ജില്ല" },
  intro: {
    en: "Pick a place to see who represents it. Pilot area: Ernakulam Lok Sabha constituency.",
    ml: "ആര് പ്രതിനിധീകരിക്കുന്നു എന്നറിയാൻ ഒരു സ്ഥലം തിരഞ്ഞെടുക്കുക. പൈലറ്റ് പ്രദേശം: എറണാകുളം ലോക്സഭാ മണ്ഡലം.",
  },
  blocks: {
    glance: { en: "Ernakulam at a glance, 2026-27", ml: "എറണാകുളം ഒറ്റനോട്ടത്തിൽ, 2026-27" },
    lokSabha: { en: "Lok Sabha constituency", ml: "ലോക്സഭാ മണ്ഡലം" },
    assembly: { en: "Assembly constituencies", ml: "നിയമസഭാ മണ്ഡലങ്ങൾ" },
    corporation: { en: "Municipal corporation", ml: "മുനിസിപ്പൽ കോർപ്പറേഷൻ" },
  },
} satisfies Record<string, Localized | Record<string, Localized>>;

/**
 * Election filter on the Lok Sabha block (not in Figma 03; awaiting owner approval). The choice is kept in
 * `?election=` and passed on in the Lok Sabha seat links. Lok Sabha options filter the MPs (on /browse and the seat
 * page); Assembly options filter the MLAs of the seat page's assembly list. See lib/api/adapters/browse.ts, places.ts.
 * ML strings below are drafts — marked for native review.
 */
export type ElectionType = "ac_general" | "pc_general";
export type ElectionOption = { key: string; type: ElectionType; year: number };

/** Replace with /elections when integrated (GET /elections: type ac_general = Assembly, pc_general = Lok Sabha, year). */
export const electionOptions: ElectionOption[] = [
  { key: "assembly-2026", type: "ac_general", year: 2026 },
  { key: "assembly-2021", type: "ac_general", year: 2021 },
  { key: "lok-sabha-2024", type: "pc_general", year: 2024 },
  { key: "lok-sabha-2019", type: "pc_general", year: 2019 },
];

/** Value of `?election=` for "Now" (also what no param or an unknown value means). */
export const ELECTION_NOW = "none";

/** The option of a `?election=` value, or null for "Now" (no param, "none" or an unknown value). */
export function findElection(v: string | string[] | undefined): ElectionOption | null {
  const key = Array.isArray(v) ? v[0] : v;
  return electionOptions.find((o) => o.key === key) ?? null;
}

/** `href` with the chosen election passed on (`?election=…`); unchanged for "Now". */
export function withElection(href: string, election: ElectionOption | null): string {
  return election ? `${href}?election=${election.key}` : href;
}

/**
 * A term as a range ("2026–2031"). By default the house elected in `start`: election year to election year + 5.
 * Pass `end` when the real end is known (a council term "2025-2030", an `end_on` date). The site's one term format.
 */
export function termRange(start: number, end: number = start + 5): string {
  return `${start}–${end}`;
}

/**
 * API people filters for an option: `election_type` and `tenure` ("2019-2024"). Tenure also matches terms that only
 * overlap by a year, so callers keep only rows whose `term` equals `term` here (the election year).
 */
export function electionQuery(o: ElectionOption) {
  return {
    electionType: o.type === "ac_general" ? ("assembly" as const) : ("lok_sabha" as const),
    tenure: `${o.year}-${o.year + 5}`,
    term: String(o.year),
  };
}

export const electionFilterCopy = {
  /** Accessible name of the filter. ML: review */
  label: { en: "Election", ml: "തിരഞ്ഞെടുപ്പ്" },
  /** ML: review */
  now: { en: "Now (current representatives)", ml: "ഇപ്പോൾ (നിലവിലെ പ്രതിനിധികൾ)" },
  /** ML: review */
  types: {
    ac_general: { en: "Assembly election", ml: "നിയമസഭാ തിരഞ്ഞെടുപ്പ്" },
    pc_general: { en: "Lok Sabha election", ml: "ലോക്സഭാ തിരഞ്ഞെടുപ്പ്" },
  } satisfies Record<ElectionType, Localized>,
};

/** "Assembly election 2026" */
export function electionName(o: ElectionOption): Localized {
  const t = electionFilterCopy.types[o.type];
  return { en: `${t.en} ${o.year}`, ml: `${t.ml} ${o.year}` };
}

/** "Assembly election 2026 · 2026–2031" */
export function electionLabel(o: ElectionOption): Localized {
  const n = electionName(o);
  return { en: `${n.en} · ${termRange(o.year)}`, ml: `${n.ml} · ${termRange(o.year)}` };
}

/** "Slot · At a glance" — four Glance tiles. */
export const glanceStats: GlanceStat[] = [
  {
    id: "representatives",
    icon: "user",
    label: { en: "Representatives", ml: "പ്രതിനിധികൾ" },
    value: { en: "8", ml: "8" },
    caption: { en: "1 MP and 7 MLAs", ml: "1 എം.പി, 7 എം.എൽ.എമാർ" },
  },
  {
    id: "projects",
    icon: "works",
    label: { en: "Projects", ml: "പദ്ധതികൾ" },
    value: { en: "184", ml: "184" },
    caption: { en: "MLA and MP works, 7 seats", ml: "7 മണ്ഡലങ്ങളിൽ" },
  },
  {
    id: "mla-mp-funds",
    icon: "rupee",
    label: { en: "MLA and MP funds", ml: "എം.എൽ.എ, എം.പി ഫണ്ട്" },
    value: { en: "₹45.25 Cr", ml: "₹45.25 കോടി" },
    caption: { en: "a year: 7 MLAs ₹40.25 Cr + MP ₹5 Cr", ml: "വർഷം: എം.എൽ.എ ₹40.25 + എം.പി ₹5 കോടി" },
  },
  {
    id: "plan-fund",
    icon: "rupee",
    label: { en: "Plan fund", ml: "പദ്ധതി ഫണ്ട്" },
    value: { en: "₹160 Cr", ml: "₹160 കോടി" },
    caption: { en: "to local bodies, 7 seats", ml: "തദ്ദേശ സ്ഥാപനങ്ങൾക്ക്" },
  },
];

/** Lok Sabha constituency row → the Lok Sabha place page (04 template). Figma go:09 opened the MP page. */
export const lokSabha: PlaceLink = {
  id: "ernakulam-ls",
  icon: "landmark",
  title: { en: "Ernakulam", ml: "എറണാകുളം" },
  caption: { en: "MP: [MP name] · 7 assembly constituencies", ml: "എം.പി: [എം.പിയുടെ പേര്] · 7 നിയമസഭാ മണ്ഡലങ്ങൾ" },
  href: routes.place("ernakulam-lok-sabha"),
};

/** Assembly constituency rows → 04 Assembly constituency (go:04). Figma order. */
export const assemblyConstituencies: PlaceLink[] = [
  {
    id: "kalamassery",
    icon: "pin",
    title: { en: "Kalamassery", ml: "കളമശ്ശേരി" },
    caption: { en: "MLA: [MLA name] · 6 local bodies", ml: "എം.എൽ.എ: [എം.എൽ.എയുടെ പേര്] · 6 തദ്ദേശ സ്ഥാപനങ്ങൾ" },
    href: routes.place("kalamassery"),
  },
  ...(
    [
      ["paravur", "Paravur", "പറവൂർ"],
      ["vypeen", "Vypeen", "വൈപ്പിൻ"],
      ["kochi", "Kochi", "കൊച്ചി"],
      ["thrippunithura", "Thrippunithura", "തൃപ്പൂണിത്തുറ"],
      ["ernakulam", "Ernakulam", "എറണാകുളം"],
      ["thrikkakara", "Thrikkakara", "തൃക്കാക്കര"],
    ] as const
  ).map(([slug, en, ml]) => ({
    id: slug,
    icon: "pin" as const,
    title: { en, ml },
    caption: assemblyCaption,
    href: routes.place(slug),
  })),
];

/** Municipal corporation row → 06 Corporation (go:06). */
export const corporation: PlaceLink = {
  id: "kochi-corporation",
  icon: "building",
  title: { en: "Kochi Corporation", ml: "കൊച്ചി കോർപ്പറേഷൻ" },
  caption: { en: "Mayor: [Mayor name]", ml: "മേയർ: [മേയറുടെ പേര്]" },
  href: routes.place("kochi-corporation"),
};
