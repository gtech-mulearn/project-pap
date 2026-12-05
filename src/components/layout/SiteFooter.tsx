import Link from "next/link";
import { site } from "@/data/site";
import type { Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { VerifyMark } from "@/components/ui/VerifyMark";

/**
 * Figma "Footer". Desktop: px 160, py 24, links in a wrapping row (gap 16).
 * Phone: px 16, py 20, links stacked (gap 6) inside a 20 px-high clipped box —
 * as drawn in Figma, which hides the "Prototype…" line on phones.
 */
export function SiteFooter({ lang }: { lang: Lang }) {
  return (
    <footer className="w-full border-t border-border bg-surface">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start gap-2 overflow-hidden px-4 py-5 desktop:px-40 desktop:py-6">
        <p className="t-caption w-full text-body">{site.footer.records[lang]}</p>
        <div className="flex w-full items-center gap-2">
          <VerifyMark />
          <p className="t-caption min-w-px flex-1 text-body">{site.footer.verify[lang]}</p>
        </div>
        <div className="flex h-5 w-full flex-col items-start gap-1.5 overflow-hidden desktop:h-auto desktop:flex-row desktop:flex-wrap desktop:gap-x-4 desktop:gap-y-0 desktop:whitespace-nowrap">
          <Link
            href={routes.about}
            className="t-strong w-full text-label desktop:w-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
          >
            {site.nav.about[lang]}
          </Link>
          <p className="t-caption w-full text-muted-foreground desktop:w-auto">{site.footer.prototype[lang]}</p>
        </div>
      </div>
    </footer>
  );
}
