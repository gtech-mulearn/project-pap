"use client";

import { useLanguage } from "@/hooks/useLanguage";
import type { Lang } from "@/lib/i18n";
import { site } from "@/data/site";

const options: Lang[] = ["en", "ml"];

/** Figma component "v5/Language toggle" (145:47): desktop segmented English | മലയാളം switch. */
export function LanguageToggle({ lang }: { lang: Lang }) {
  const { setLanguage, pending } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language"
      aria-busy={pending}
      className="flex shrink-0 items-start gap-1 rounded-pill border border-cream-500 bg-surface p-1"
    >
      {options.map((option) => {
        const active = option === lang;
        return (
          <button
            key={option}
            type="button"
            lang={option}
            aria-pressed={active}
            onClick={() => !active && setLanguage(option)}
            className={`cursor-pointer overflow-hidden rounded-pill px-3 py-1 text-[12.5px] leading-[18px] font-normal whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label ${
              active ? "bg-inverse text-on-inverse" : "text-ink"
            }`}
          >
            {site.languageNames[option]}
          </button>
        );
      })}
    </div>
  );
}
