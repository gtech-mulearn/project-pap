"use client";

import { useLanguage } from "@/hooks/useLanguage";
import type { Lang } from "@/lib/i18n";
import { site } from "@/data/site";

const options: Lang[] = ["en", "ml"];

/** Text follows the page font in v3 ("English" is set in Anek Malayalam on the ML frames). */
const pageFont = (lang: Lang) => ({ fontFamily: lang === "ml" ? "var(--font-ml)" : "var(--font-latin)" });

/**
 * Label size and vertical position from the v3 text boxes (pill top → text top, box height): "English" 14.5 px
 * (Anek Latin box 16 at +7.5; in Anek Malayalam on the ML page, box 21 at +7), "മലയാളം" 15 px (box 21 at +6.5).
 */
const label = (option: Lang, page: Lang) =>
  option === "ml" ? "text-[15px] pt-[6.5px] leading-[21px]" : page === "ml" ? "text-[14.5px] pt-[7px] leading-[21px]" : "text-[14.5px] pt-[7.5px] leading-[16px]";

/**
 * v3 01 Home language controls (Home only; inner pages keep the v5 LanguageToggle / LanguagePill).
 * Desktop: segmented switch 173.7 × 42 (EN frame), cream with #EFE6CC border, r 20, p 4; active segment ink, r 17.
 * Phone: pill 42 px high with the other language (Anek Malayalam, box 21 at +11), px 15, r 20.
 */
export function HomeLanguageSwitch({ lang }: { lang: Lang }) {
  const { setLanguage, pending } = useLanguage();
  const other: Lang = lang === "en" ? "ml" : "en";

  return (
    <>
      <div
        role="group"
        aria-label="Language"
        aria-busy={pending}
        className="hidden shrink-0 items-start rounded-[20px] border border-[#efe6cc] bg-page p-[3px] desktop:flex"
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
              style={pageFont(lang)}
              className={`flex h-[34px] cursor-pointer items-start rounded-[17px] px-[14px] font-bold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label ${label(option, lang)} ${
                active ? "bg-inverse text-on-inverse" : "text-ink"
              }`}
            >
              {site.languageNames[option]}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        lang={other}
        aria-busy={pending}
        onClick={() => setLanguage(other)}
        className="flex h-[42px] shrink-0 cursor-pointer items-start rounded-[20px] border border-[#efe6cc] bg-page px-[14px] pt-2.5 text-[14.5px] leading-[21px] font-bold whitespace-nowrap text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label desktop:hidden"
        style={{ fontFamily: "var(--font-ml)" }}
      >
        {site.languageNames[other]}
      </button>
    </>
  );
}
