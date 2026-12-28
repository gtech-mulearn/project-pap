import type { Localized } from "@/lib/i18n";

/**
 * Copy for the site's 404 (components/not-found/NotFoundView). The Malayalam copy is our translation and needs a
 * native check.
 */
export const notFoundCopy = {
  /** Page <title>. */
  pageName: { en: "Page not found", ml: "പേജ് കണ്ടെത്താനായില്ല" },
  eyebrow: { en: "Error 404", ml: "പിശക് 404" },
  title: { en: "This page could not be found", ml: "ഈ പേജ് കണ്ടെത്താനായില്ല" },
  home: { en: "Back to home", ml: "ഹോമിലേക്ക് മടങ്ങുക" },
  suggestionsTitle: { en: "Try one of these", ml: "ഇവയിൽ ഒന്ന് തുറക്കുക" },
  /** The pilot district's page, and its Lok Sabha seat (the MP and the seven MLAs' seats). */
  districts: { en: "Browse the district", ml: "ജില്ല കാണുക" },
  representatives: { en: "MPs & MLAs", ml: "എം.പി.യും എം.എൽ.എ.മാരും" },
  /** The staff console's 404: its hostname serves only /admin. */
  console: { en: "Open the staff console", ml: "സ്റ്റാഫ് കൺസോൾ തുറക്കുക" },
} satisfies Record<string, Localized>;
