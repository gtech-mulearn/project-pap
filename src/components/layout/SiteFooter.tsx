import Link from "next/link";
import { KasavuBorder } from "@/components/art";
import { localePath, t } from "@/lib/i18n";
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
          <nav className="flex items-center gap-4.5 font-bold">
            <Link href={localePath(lang, "/why")}>{t(lang, "footer.why")}</Link>
            <Link href={localePath(lang, "/about")}>{t(lang, "footer.about")}</Link>
          </nav>
          <MuLearnBadge lang={lang} />
          <p>
            {t(lang, "footer.prototype")}{" "}
            <Link href={localePath(lang, "/design-system")} className="text-footer-accent underline underline-offset-4">
              {t(lang, "footer.designSystem")}
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
