import type { Localized } from "@/lib/i18n";

/** 20 Source record (/source/[id]): the record's view data (filled from the API) and the page's copy. */
export type SourceRecord = {
  id: string;
  kind: Localized;
  title: Localized;
  issuer: Localized;
  /** Official record ID as printed; absent when the record has none (the card then shows no ID pill). */
  recordId?: string;
  /** Date the issuer issued it (Facts "Issued"). */
  issued?: string;
  /** Date it was added to the platform (Facts "Added here"; also the page's "Last updated"). */
  added?: string;
  /** The official document. Without it the button is not shown. */
  url?: string;
};

export const recordCopy = {
  eyebrow: { en: "Source", ml: "ഉറവിടം" },
  title: { en: "Source record", ml: "ഉറവിട രേഖ" },
  intro: { en: "The official document a figure comes from.", ml: "ഒരു കണക്ക് വരുന്ന ഔദ്യോഗിക രേഖ." },
  issued: { en: "Issued", ml: "പുറപ്പെടുവിച്ചത്" },
  added: { en: "Added here", ml: "ഇവിടെ ചേർത്തത്" },
  usedOn: { en: "Used on", ml: "ഉപയോഗിച്ചത്" },
  newTab: { en: "(opens in a new tab)", ml: "(പുതിയ ടാബിൽ തുറക്കും)" },
  openOriginal: { en: "Open the original document", ml: "യഥാർത്ഥ രേഖ തുറക്കുക" },
  verifyTitle: { en: "What the ? means", ml: "? എന്താണ്" },
  verifyText: {
    en: "The figure comes from an official report but has not yet been checked independently. A vetting team will do this in a later phase.",
    ml: "ഈ കണക്ക് ഔദ്യോഗിക റിപ്പോർട്ടിൽ നിന്നുള്ളതാണ്, പക്ഷേ ഇതുവരെ സ്വതന്ത്രമായി പരിശോധിച്ചിട്ടില്ല. പിന്നീടുള്ള ഘട്ടത്തിൽ ഒരു പരിശോധനാ സംഘം അത് ചെയ്യും.",
  },
} satisfies Record<string, Localized>;
