import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import type { PartyId } from "@/data/parties";
import type { TileIconName } from "@/components/ui/TileIcon";
import { home } from "@/data/home";

/**
 * 04 Assembly constituency (Figma 194:6369 / 194:6838 / 194:6613 / 194:7082).
 * Mock data copied from the Figma frames; names in [brackets] are Figma placeholders.
 * Only Kalamassery is drawn in Figma — other slugs have no data and return 404.
 */

type ChainEntry = { avatar: string; party?: PartyId; label: Localized; name: Localized; href?: string };

type Person = { href: string; initials: string; party: PartyId; label: Localized; name: Localized; role: Localized };

type LocalBody = { id: string; icon: TileIconName; title: Localized; caption: Localized; href: string };

export type AssemblyConstituency = {
  slug: string;
  name: Localized;
  hero: { eyebrow: Localized; summary: Localized; facts: Localized[] };
  chain: ChainEntry[];
  peopleTitle: Localized;
  people: Person[];
  localBodiesTitle: Localized;
  localBodies: LocalBody[];
  projects: { icon: TileIconName; title: Localized; caption: Localized; href: string };
};

/** Copy shared by every assembly constituency screen. */
export const placeCopy = {
  chainLabel: { en: "In charge here", ml: "ഇവിടെ ചുമതലയുള്ളവർ" },
  crumbs: {
    kerala: { en: "Kerala", ml: "കേരളം" },
    district: { en: "Ernakulam", ml: "എറണാകുളം" },
  },
  /** Anchor of the "Local bodies" block; the chain's local-bodies pill (go:04, this screen) jumps here. */
  localBodiesAnchor: "local-bodies",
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
      party: "inc",
      label: { en: "Lok Sabha · Ernakulam", ml: "ലോക്സഭ · എറണാകുളം" },
      name: { en: "[MP name]", ml: "[എം.പിയുടെ പേര്]" },
      href: routes.person("mp-sample"), // go:09
    },
    {
      avatar: "ML",
      party: "iuml",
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
      href: routes.person("mla-sample"), // go:08
      initials: "ML",
      party: "iuml",
      label: { en: "Assembly", ml: "നിയമസഭ" },
      name: { en: "[MLA name]", ml: "[എം.എൽ.എയുടെ പേര്]" },
      role: { en: "MLA, Kalamassery", ml: "എം.എൽ.എ, കളമശ്ശേരി" },
    },
    {
      href: routes.person("mp-sample"), // go:09
      initials: "MP",
      party: "inc",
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

const assemblyConstituencies: Record<string, AssemblyConstituency> = { kalamassery };

export function getAssemblyConstituency(slug: string): AssemblyConstituency | undefined {
  return Object.hasOwn(assemblyConstituencies, slug) ? assemblyConstituencies[slug] : undefined;
}
