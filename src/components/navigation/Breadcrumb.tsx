import Link from "next/link";
import { Fragment } from "react";
import { site } from "@/data/site";
import type { Lang, Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { BackButton } from "@/components/navigation/BackButton";

export type Crumb = { label: Localized; href?: string };

type BreadcrumbProps = {
  lang: Lang;
  /** Trail after "Home"; the last item is the current page. */
  trail: Crumb[];
  /** Start the trail with "Home" (02 Search). Place screens start at "Kerala" instead (03). */
  withHome?: boolean;
  /** Computed "Last updated …" text (20: the record's "Added here" date). Defaults to the site date. */
  lastUpdated?: string;
};

const sep = "font-latin shrink-0 text-muted-foreground";

/**
 * Figma "Breadcrumb" with "You are in" trail.
 * Desktop: "‹ Back · Home › … " with "Last updated" on the right (px 160, pt 20).
 * Phone: "Home › …" with "Last updated" below (px 16, pt 12, pb 4, gap 8).
 */
export function Breadcrumb({ lang, trail, withHome = true, lastUpdated }: BreadcrumbProps) {
  const items: Crumb[] = withHome ? [{ label: site.breadcrumb.home, href: routes.home }, ...trail] : trail;

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start gap-2 px-4 pt-3 pb-1 whitespace-nowrap desktop:flex-row desktop:items-center desktop:px-40 desktop:pt-5 desktop:pb-0">
      <nav
        aria-label="Breadcrumb"
        className="flex w-full flex-wrap content-center items-center gap-x-2 gap-y-1 overflow-hidden desktop:min-w-px desktop:flex-1"
      >
        <span className="hidden items-center gap-2 desktop:flex">
          <BackButton variant="text" label={site.breadcrumb.back[lang]} />
          <span aria-hidden className={`${sep} text-[16px] leading-[24px]`}>
            ·
          </span>
        </span>
        {items.map((item, i) => {
          const current = i === items.length - 1;
          return (
            <Fragment key={i}>
              {i > 0 && (
                <span aria-hidden className={`${sep} text-[14px] leading-[24px]`}>
                  ›
                </span>
              )}
              {current || !item.href ? (
                <span aria-current={current ? "page" : undefined} className="shrink-0 text-[14px] leading-[20px] font-bold text-ink">
                  {item.label[lang]}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="shrink-0 text-[14px] leading-[24px] font-normal text-label focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
                >
                  {item.label[lang]}
                </Link>
              )}
            </Fragment>
          );
        })}
      </nav>
      <p className="t-caption shrink-0 text-muted-foreground">{lastUpdated ?? site.lastUpdated[lang]}</p>
    </div>
  );
}
