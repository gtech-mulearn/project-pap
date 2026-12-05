import Link from "next/link";
import { site } from "@/data/site";
import type { Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { TileIcon } from "@/components/ui/TileIcon";
import { LocationPill } from "@/components/ui/LocationPill";
import { SearchField } from "@/components/ui/SearchField";
import { LanguageToggle } from "@/components/navigation/LanguageToggle";
import { LanguagePill } from "@/components/navigation/LanguagePill";
import { BackButton } from "@/components/navigation/BackButton";

type SiteHeaderProps = {
  lang: Lang;
  /**
   * "home": 01 Home top bar (logo, links, toggle; phone header without back button).
   * "page": inner screens (adds location pill + search field on desktop, back button on phone).
   */
  variant: "home" | "page";
  /** Desktop nav link for the screen being shown (marked aria-current). */
  current?: "browse" | "about";
  /** Phone header title. Defaults to the platform name (a link to Home); 03 shows the screen name. */
  phoneTitle?: string;
};

const navLink =
  "t-strong shrink-0 whitespace-nowrap text-label focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label";

/** Desktop "Top bar" (≥1024 px) and "Phone header" (component 46:63, <1024 px). */
export function SiteHeader({ lang, variant, current, phoneTitle }: SiteHeaderProps) {
  const inner = variant === "page";

  return (
    <header>
      {/* Desktop — Top bar: px 40, py 16, gap 24 */}
      <div className="hidden w-full items-center gap-6 border-b border-cream-500 bg-surface px-10 py-4 desktop:flex">
        {/* Below ~1300 px (no Figma frame) the inner-page bar would overflow: the search field
            shrinks first (min 200 px), then the wordmark truncates. At 1440 nothing shrinks. */}
        <Link href={routes.home} className={`flex items-center gap-3 ${inner ? "min-w-0" : "shrink-0"}`}>
          <TileIcon icon="landmark" size={40} />
          <span className="t-strong truncate whitespace-nowrap text-ink">{site.name[lang]}</span>
        </Link>
        <div className="min-w-px flex-1" />
        {inner && (
          <>
            <LocationPill lang={lang} />
            {/* Search field: 400 px in the EN frame, 290 px in the ML frame */}
            <SearchField
              placeholder={site.searchPlaceholder[lang]}
              label={site.searchLabel[lang]}
              className={`min-w-[200px] shrink-[4] ${lang === "ml" ? "w-[290px]" : "w-[400px]"}`}
            />
          </>
        )}
        <nav className="contents" aria-label="Main">
          <Link href={routes.browse()} aria-current={current === "browse" ? "page" : undefined} className={navLink}>
            {site.nav.browse[lang]}
          </Link>
          <Link href={routes.about} aria-current={current === "about" ? "page" : undefined} className={navLink}>
            {site.nav.about[lang]}
          </Link>
        </nav>
        <LanguageToggle lang={lang} />
      </div>

      {/* Phone — Phone header: px 16, py 12, gap 12. Back button hidden on Home (Figma note). */}
      <div className="flex w-full items-center gap-3 border-b border-line-soft bg-surface px-4 py-3 desktop:hidden">
        {inner && <BackButton variant="circle" label={site.breadcrumb.backLabel[lang]} />}
        {phoneTitle ? (
          <p className="t-title min-w-px flex-1 text-ink">{phoneTitle}</p>
        ) : (
          <Link href={routes.home} className="t-title min-w-px flex-1 text-ink">
            {site.name[lang]}
          </Link>
        )}
        <LanguagePill lang={lang} />
      </div>
    </header>
  );
}
