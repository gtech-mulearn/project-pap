export type Lang = "en" | "ml";

export const LANG_COOKIE = "lang";

export function toLang(value: string | undefined | null): Lang {
  return value === "ml" ? "ml" : "en";
}

/** A string available in both English and Malayalam. */
export type Localized = Record<Lang, string>;
