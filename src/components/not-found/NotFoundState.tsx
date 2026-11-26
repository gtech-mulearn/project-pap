import Link from "next/link";
import type { Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { site } from "@/data/site";
import { notFoundCopy as copy, notFoundVariants, type NotFoundVariant } from "@/data/not-found";
import { Block } from "@/components/ui/Block";
import { ListRow } from "@/components/ui/ListRow";
import { SearchField } from "@/components/ui/SearchField";
import { NotFoundIllustration } from "@/components/not-found/NotFoundIllustration";

type Action = { label: string; href: string };

type NotFoundStateProps = {
  lang: Lang;
  /** Picks the default copy, secondary link and suggestions. */
  variant?: NotFoundVariant;
  title?: string;
  description?: string;
  primaryAction?: Action;
  secondaryAction?: Action;
  className?: string;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label";
const pill = `t-strong flex h-[46px] items-center justify-center rounded-pill px-5 whitespace-nowrap ${focus}`;
/** Figma placeholder names ("MP: [MP name] · …"): the subtitle is hidden until real names exist in the data. */
const placeholder = /\[[^\]]*\]/;
/** Text enters once, in order; motion-safe only. */
const enter = (delay: string) => `motion-safe:animate-fade-up ${delay}`;

/**
 * Body of a 404 (no Figma frame): same Main container, type styles, Block and List rows as the v5 pages.
 * Desktop: text and actions left, illustration right; suggestions below in two columns.
 * Phone: illustration first, full-width buttons, a search field (the phone header has none), then suggestions.
 * Renders the page's <main> and its only <h1>; the caller renders SiteHeader.
 */
export function NotFoundState({ lang, variant = "page", title, description, primaryAction, secondaryAction, className = "" }: NotFoundStateProps) {
  const v = notFoundVariants[variant];
  const primary = primaryAction ?? { label: copy.home[lang], href: routes.home };
  const secondary = secondaryAction ?? { label: v.secondary.label[lang], href: v.secondary.href };

  return (
    <main
      className={`mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-8 overflow-hidden px-4 pt-6 pb-8 desktop:gap-12 desktop:px-40 desktop:pt-12 desktop:pb-16 ${className}`}
    >
      <div className="flex w-full flex-col items-center gap-6 desktop:flex-row desktop:gap-16">
        <NotFoundIllustration className="max-w-[350px] desktop:order-last desktop:max-w-[520px] desktop:basis-[46%] desktop:shrink-0" />

        <div className="flex w-full flex-col items-start gap-6 desktop:max-w-[560px] desktop:flex-1">
          <div className="flex w-full flex-col items-start gap-2">
            <p className={`t-label w-full text-label ${enter("")}`}>{copy.eyebrow[lang]}</p>
            <h1 className={`t-h2 desktop:t-display w-full text-balance text-ink ${enter("[animation-delay:80ms]")}`}>{title ?? v.title[lang]}</h1>
            <p className={`t-body w-full max-w-[52ch] text-body ${enter("[animation-delay:160ms]")}`}>{description ?? v.description[lang]}</p>
          </div>

          <div className={`flex w-full flex-col gap-3 desktop:w-auto desktop:flex-row ${enter("[animation-delay:240ms]")}`}>
            <Link href={primary.href} className={`${pill} bg-inverse text-on-inverse`}>
              {primary.label}
            </Link>
            <Link href={secondary.href} className={`${pill} border border-cream-500 bg-surface text-ink`}>
              {secondary.label}
            </Link>
          </div>

          {/* Desktop already has the search field in the top bar */}
          <SearchField
            placeholder={site.searchPlaceholder[lang]}
            label={site.searchLabel[lang]}
            className={`w-full desktop:hidden ${enter("[animation-delay:320ms]")}`}
          />
        </div>
      </div>

      <Block title={copy.suggestionsTitle[lang]}>
        <div className="grid w-full grid-cols-1 gap-3 desktop:grid-cols-2">
          {v.suggestions.map((s) => (
            <ListRow key={s.id} href={s.href} icon={s.icon} title={s.title[lang]} caption={placeholder.test(s.caption[lang]) ? "" : s.caption[lang]} />
          ))}
        </div>
      </Block>
    </main>
  );
}
