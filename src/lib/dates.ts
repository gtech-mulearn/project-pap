import type { Lang } from "@/lib/i18n";

const formats: Record<Lang, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }),
  ml: new Intl.DateTimeFormat("ml-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }),
};

/**
 * "2026-10-04" → "4 Oct 2026" / "4 ഒക്ടോ 2026" (Figma 20). Intl's Malayalam order is "2026 ഒക്ടോ 4",
 * so the parts are put in Figma's day-month-year order; the month names come from Intl, not a typed list.
 */
export function formatDate(iso: string, lang: Lang): string {
  const part = Object.fromEntries(formats[lang].formatToParts(new Date(iso)).map((p) => [p.type, p.value]));
  return `${part.day} ${part.month} ${part.year}`;
}
