export type Lang = "en" | "ml";

export const LANG_COOKIE = "lang";

export function toLang(value: string | undefined | null): Lang {
  return value === "ml" ? "ml" : "en";
}

/** A string available in both English and Malayalam. */
export type Localized = Record<Lang, string>;

/** A Localized built from one function of the language: mapLocalized((lang) => `${role[lang]} ${range}`). */
export const mapLocalized = (f: (lang: Lang) => string): Localized => ({ en: f("en"), ml: f("ml") });
