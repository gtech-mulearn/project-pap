import { KasavuBorder } from "@/components/art";
import { t } from "@/lib/i18n";
import { MuLearnBadge } from "./MuLearnBadge";
import type { SiteFooterProps } from "./layout.types";

/** Figma V6/Footer (600:21641), without its links: the main pages are in the header menu (#229). */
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
        <MuLearnBadge lang={lang} />
      </div>
    </footer>
  );
}
