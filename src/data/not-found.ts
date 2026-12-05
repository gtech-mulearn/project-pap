import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { browseCopy, assemblyConstituencies, corporation, lokSabha, type PlaceLink } from "@/data/browse";
import { getProjectsIn } from "@/data/projects";
import { about } from "@/data/about";

/**
 * 404 "Not found" (no Figma frame; designed to match the v5 pages). Copy for each variant of NotFoundState.
 * Suggested links reuse rows that already exist (Browse, Projects), so every target is a real, built route.
 * The Malayalam copy is our translation and needs a native check.
 */
export type NotFoundVariant = "page" | "candidate" | "constituency" | "record";

const kalamassery = assemblyConstituencies[0];
const kalamasseryProjects = getProjectsIn("kalamassery")!;

const projects: PlaceLink = {
  id: "projects-kalamassery",
  icon: "works",
  title: kalamasseryProjects.title,
  caption: { en: "", ml: "" }, // title only, like the other suggestion cards
  href: routes.projectsIn("kalamassery"),
};
const browse = { label: browseCopy.pageName, href: routes.browse() };

export const notFoundCopy = {
  /** Page <title> and phone header title. */
  pageName: { en: "Page not found", ml: "പേജ് കണ്ടെത്താനായില്ല" },
  eyebrow: { en: "Error 404", ml: "പിശക് 404" },
  home: { en: "Back to home", ml: "ഹോമിലേക്ക് മടങ്ങുക" },
  suggestionsTitle: { en: "Try one of these", ml: "ഇവയിൽ ഒന്ന് തുറക്കുക" },
} satisfies Record<string, Localized>;

export const notFoundVariants: Record<
  NotFoundVariant,
  { title: Localized; description: Localized; secondary: { label: Localized; href: string }; suggestions: PlaceLink[] }
> = {
  page: {
    title: { en: "This page could not be found", ml: "ഈ പേജ് കണ്ടെത്താനായില്ല" },
    description: {
      en: "The address may be mistyped, or the page may have moved. Start from a place, or search by name.",
      ml: "വിലാസം തെറ്റായി ടൈപ്പ് ചെയ്തതാകാം, അല്ലെങ്കിൽ പേജ് മാറിയിരിക്കാം. ഒരു സ്ഥലത്തുനിന്ന് തുടങ്ങുക, അല്ലെങ്കിൽ പേര് തിരയുക.",
    },
    secondary: browse,
    // No About row: About is already in the top bar
    suggestions: [lokSabha, kalamassery, corporation, projects],
  },
  candidate: {
    title: { en: "This representative could not be found", ml: "ഈ ജനപ്രതിനിധിയെ കണ്ടെത്താനായില്ല" },
    description: {
      en: "There is no profile at this address. Find your MLA, MP or local representative by place.",
      ml: "ഈ വിലാസത്തിൽ ഒരു പ്രൊഫൈലും ഇല്ല. നിങ്ങളുടെ എം.എൽ.എ, എം.പി, തദ്ദേശ ജനപ്രതിനിധി എന്നിവരെ സ്ഥലം വഴി കണ്ടെത്തുക.",
    },
    secondary: browse,
    suggestions: [lokSabha, kalamassery, corporation],
  },
  constituency: {
    title: { en: "This place could not be found", ml: "ഈ സ്ഥലം കണ്ടെത്താനായില്ല" },
    description: {
      en: "There is no constituency or local body at this address. The pilot covers the Ernakulam Lok Sabha constituency.",
      ml: "ഈ വിലാസത്തിൽ ഒരു മണ്ഡലമോ തദ്ദേശ സ്ഥാപനമോ ഇല്ല. പൈലറ്റ് എറണാകുളം ലോക്സഭാ മണ്ഡലത്തിലാണ്.",
    },
    secondary: browse,
    suggestions: [lokSabha, kalamassery, corporation],
  },
  record: {
    title: { en: "This record could not be found", ml: "ഈ രേഖ കണ്ടെത്താനായില്ല" },
    description: {
      en: "No official record has this ID yet. Records are added only from official public sources.",
      ml: "ഈ ഐ.ഡിയിൽ ഇതുവരെ ഒരു ഔദ്യോഗിക രേഖയും ഇല്ല. ഔദ്യോഗിക പൊതു ഉറവിടങ്ങളിൽ നിന്നുള്ള രേഖകൾ മാത്രമേ ചേർക്കൂ.",
    },
    secondary: { label: about.title, href: routes.about },
    suggestions: [projects, kalamassery, corporation],
  },
};
