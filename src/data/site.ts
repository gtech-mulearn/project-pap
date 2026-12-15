import type { Localized } from "@/lib/i18n";

/** Copy shared by every screen's header and footer (Figma: Top bar, Phone header, Footer). */
export const site = {
  name: {
    en: "Political Accountability Platform",
    ml: "രാഷ്ട്രീയ ഉത്തരവാദിത്ത പ്ലാറ്റ്ഫോം",
  },
  nav: {
    browse: { en: "Browse by place", ml: "സ്ഥലം വഴി കണ്ടെത്തുക" },
    about: { en: "About", ml: "ഈ പ്ലാറ്റ്ഫോം" },
  },
  languageNames: { en: "English", ml: "മലയാളം" },
  breadcrumb: {
    back: { en: "‹ Back", ml: "‹ തിരികെ" },
    backLabel: { en: "Back", ml: "തിരികെ" },
    home: { en: "Home", ml: "ഹോം" },
  },
  lastUpdated: {
    en: "Last updated 12 Oct 2026",
    ml: "അവസാനം പുതുക്കിയത് 12 ഒക്ടോ 2026",
  },
  /** Pilot location shown in the location pill (Figma "go:03"). */
  location: { en: "Ernakulam", ml: "എറണാകുളം" },
  searchPlaceholder: {
    en: "Search a name, ward or place",
    ml: "പേര്, വാർഡ് അല്ലെങ്കിൽ സ്ഥലം തിരയുക",
  },
  searchLabel: { en: "Search", ml: "തിരയുക" },
  footer: {
    records: {
      en: "Official public records only. Every figure links to its source.",
      ml: "ഔദ്യോഗിക പൊതുരേഖകൾ മാത്രം. ഓരോ കണക്കും അതിന്റെ ഉറവിടത്തിലേക്ക് നയിക്കുന്നു.",
    },
    verify: {
      en: "marks a figure awaiting independent verification.",
      ml: "സ്വതന്ത്ര പരിശോധന കാത്തിരിക്കുന്ന കണക്ക്.",
    },
    prototype: {
      en: "Prototype: names, parties and figures are sample data.",
      ml: "പ്രോട്ടോടൈപ്പ്: പേരുകൾ, പാർട്ടികൾ, കണക്കുകൾ മാതൃകാ ഡാറ്റയാണ്.",
    },
  },
} satisfies {
  name: Localized;
  nav: Record<"browse" | "about", Localized>;
  languageNames: Localized;
  breadcrumb: Record<"back" | "backLabel" | "home", Localized>;
  lastUpdated: Localized;
  location: Localized;
  searchPlaceholder: Localized;
  searchLabel: Localized;
  footer: Record<"records" | "verify" | "prototype", Localized>;
};
