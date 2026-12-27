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
    kerala: { en: "Keralam", ml: "കേരളം" },
    district: { en: "Ernakulam", ml: "എറണാകുളം" },
  },
  eyebrow: { en: "Keralam › Ernakulam", ml: "കേരളം › എറണാകുളം" },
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
 * Copy of the 03 election filter (not in Figma 03; awaiting owner approval). The options, labels and links are built
 * in features/elections; the election names are liveCopy.election.kinds. ML strings below are drafts — marked for
 * native review.
 */
export const electionFilterCopy = {
  /** Accessible name of the filter. ML: review */
  label: { en: "Election", ml: "തിരഞ്ഞെടുപ്പ്" },
  /** ML: review */
  now: { en: "Now (current representatives)", ml: "ഇപ്പോൾ (നിലവിലെ പ്രതിനിധികൾ)" },
};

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
