import type { Lang } from "@/lib/i18n";

/**
 * The `lang` of a record's text on a page in `lang`: "ml" for Malayalam text on an English page, which a screen reader
 * would otherwise read with an English voice (#234). Read from the letters, as a record with no English text shows its
 * Malayalam one.
 */
export function textLang(text: string | null | undefined, lang: Lang): Lang | undefined {
  return lang !== "ml" && text && /[\u0D00-\u0D7F]/.test(text) ? "ml" : undefined;
}
