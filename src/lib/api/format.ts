import type { Lang, Localized } from "@/lib/i18n";
import { termRange } from "@/lib/format/term";
import type { Fact, LangMap } from "./types";

/**
 * Helpers for reading API values (docs §3): facts, language maps, paise.
 * They never invent a value: a missing value stays missing (null), and the caller decides what to show.
 */

/** The year of an ISO date ("2024-06-04" → 2024), or null. */
function yearOf(date: string | null | undefined): number | null {
  const y = date ? Number(date.slice(0, 4)) : NaN;
  return Number.isInteger(y) && y > 0 ? y : null;
}

/**
 * A term's years, from the API's `term`: "2024" (Assembly / Lok Sabha: the election year) or "2025-2030" /
 * "2025–2030" (councils). `startOn` / `endOn` (ISO dates, already read from their facts by the adapter), when given,
 * set the first / last year instead: a by-election winner stored as term "2021", 2022-06-03 to 2026-05-06 →
 * "2022–2026". Without an end year from the API, the first year only ("2024"): an end is never worked out.
 * null when there is no term.
 */
export function officeTermRange(
  term: string | null | undefined,
  startOn: string | null = null,
  endOn: string | null = null,
): string | null {
  const m = term?.trim().match(/^(\d{4})(?:\s*[-–]\s*(\d{4}))?$/);
  if (!m) return null;
  const termStart = Number(m[1]);
  const start = yearOf(startOn) ?? termStart;
  const end = yearOf(endOn) ?? (m[2] ? Number(m[2]) : null);
  return end === null ? String(start) : termRange(start, end);
}

/** The value of a fact, or null when the fact is missing. */
export function factValue<T>(fact: Fact<T> | null | undefined): T | null {
  return fact ? fact.value : null;
}

/** True when the fact exists and has not been checked by a second person yet (the "?"). */
export function awaitsCheck(fact: Fact<unknown> | null | undefined): boolean {
  return !!fact && fact.verified !== true;
}

/**
 * Text in the reader's language. Kerala records should hold both `en` and `ml`, but many names on the server have
 * only `en`: then the English text is shown (the name is never translated here).
 */
export function pick(map: LangMap | null | undefined, lang: Lang): string | null {
  if (!map) return null;
  return map[lang] ?? map.en ?? map.ml ?? Object.values(map).find((v): v is string => !!v) ?? null;
}

/** The languages a text is on record in. Read it before `localize`, which copies one language into the other. */
export function langsOf(map: LangMap | null | undefined): Lang[] {
  return (["en", "ml"] as const).filter((lang) => map?.[lang]?.trim());
}

/** The `lang` attribute of a text shown in the other language; undefined when it is in the page's, or missing. */
export function otherLang(langs: Lang[], lang: Lang): Lang | undefined {
  return langs.includes(lang) ? undefined : langs[0];
}

/** True when a list has texts and none of them is in the page's language; missing texts do not count. */
export function noneInLang(texts: Lang[][], lang: Lang): boolean {
  return texts.some((langs) => langs.length > 0) && texts.every((langs) => !langs.includes(lang));
}

/** A language map as the site's Localized type (both languages, each falling back to the other). */
export function localize(map: LangMap | null | undefined, fallback: Localized = { en: "", ml: "" }): Localized {
  return { en: pick(map, "en") ?? fallback.en, ml: pick(map, "ml") ?? fallback.ml };
}

/** A name stored as a fact of a language map (place names). */
export function localizeFact(fact: Fact<LangMap> | null | undefined, fallback?: Localized): Localized {
  return localize(fact?.value, fallback);
}

/** The same text in both languages (numbers, codes, terms). */
export function same(text: string): Localized {
  return { en: text, ml: text };
}

/** Builds a Localized from one template per language. */
export function both(fn: (lang: Lang) => string): Localized {
  return { en: fn("en"), ml: fn("ml") };
}

const units: Record<Lang, { crore: string; lakh: string }> = {
  en: { crore: "Cr", lakh: "L" },
  ml: { crore: "കോടി", lakh: "ലക്ഷം" },
};

const decimals = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

/**
 * Money is whole paise (1 rupee = 100 paise). Shown the way the site writes amounts:
 * 6200000000 → "₹6.2 Cr" / "₹6.2 കോടി"; 300000000 → "₹30 L" / "₹30 ലക്ഷം"; smaller amounts in full rupees.
 */
export function formatPaise(paise: number, lang: Lang): string {
  const rupees = paise / 100;
  if (Math.abs(rupees) >= 1e7) return `₹${decimals.format(rupees / 1e7)} ${units[lang].crore}`;
  if (Math.abs(rupees) >= 1e5) return `₹${decimals.format(rupees / 1e5)} ${units[lang].lakh}`;
  return `₹${decimals.format(rupees)}`;
}

/** Whole numbers with Indian digit grouping (4,82,317). */
export function formatCount(n: number): string {
  return new Intl.NumberFormat("en-IN").format(n);
}
