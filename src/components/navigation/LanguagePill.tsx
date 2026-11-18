"use client";

import { useLanguage } from "@/hooks/useLanguage";
import type { Lang } from "@/lib/i18n";
import { site } from "@/data/site";

/**
 * Phone header language pill ("go:lang"). Per the Figma component note it
 * always shows the other language, written in that language.
 */
export function LanguagePill({ lang }: { lang: Lang }) {
  const { setLanguage, pending } = useLanguage();
  const other: Lang = lang === "en" ? "ml" : "en";

  return (
    <button
      type="button"
      lang={other}
      aria-busy={pending}
      onClick={() => setLanguage(other)}
      className="font-ml flex shrink-0 cursor-pointer items-start overflow-hidden rounded-pill bg-track px-4 py-2 text-[14px] leading-[27px] font-bold whitespace-nowrap text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
    >
      {site.languageNames[other]}
    </button>
  );
}
