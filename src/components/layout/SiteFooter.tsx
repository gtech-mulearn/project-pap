import Link from "next/link";
import { KasavuBorder } from "@/components/art";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { MuLearnBadge } from "./MuLearnBadge";
import type { SiteFooterProps } from "./layout.types";

/** Figma V6/Footer (600:21641). */
export function SiteFooter({ lang }: SiteFooterProps) {
  const [beforeMark, afterMark] = t(lang, "footer.note").split("{mark}");

  return (
    <footer className="ring-on-dark bg-footer text-body text-footer-foreground">
      <KasavuBorder />
      <div className="mx-auto box-content flex max-w-band flex-wrap items-start justify-between gap-x-4.5 gap-y-3 px-4 py-5.5">
        <p>
          {beforeMark}
          <b>?</b>
          {afterMark}
        </p>
        <div className="flex flex-wrap items-center gap-4.5">
          {/* Why this exists (02) and the Design system link (23) come back when those V6 pages are built. */}
          <nav className="flex flex-wrap items-center gap-x-4.5 gap-y-2 font-bold">
            <Link href={localePath(lang, routes.browse())}>{t(lang, "footer.browse")}</Link>
            <Link href={localePath(lang, routes.results())} prefetch={false}>
              {t(lang, "results.title")}
            </Link>
            <Link href={localePath(lang, routes.changes())} prefetch={false}>
              {t(lang, "changes.title")}
            </Link>
            <Link href={localePath(lang, routes.data)}>{t(lang, "data.title")}</Link>
            <Link href={localePath(lang, routes.contributions())} prefetch={false}>
              {t(lang, "contributions.title")}
            </Link>
            <Link href={localePath(lang, "/about")}>{t(lang, "footer.about")}</Link>
          </nav>
          <MuLearnBadge lang={lang} />
        </div>
      </div>
    </footer>
  );
}
