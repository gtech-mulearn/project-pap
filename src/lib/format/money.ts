import type { Lang } from "@/lib/i18n";

const LOCALE: Record<Lang, string> = { en: "en-IN", ml: "ml-IN" };

/** A crore amount as figures: 45.25, 160, 1,240.5. At most two decimals, none when whole. */
export function formatCrore(value: number, lang: Lang): string {
  return new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: 2 }).format(value);
}
