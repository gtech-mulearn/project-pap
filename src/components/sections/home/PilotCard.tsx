import Image from "next/image";
import Link from "next/link";
import { home } from "@/data/home";
import type { Lang } from "@/lib/i18n";

/** Figma "go:04" card on 01 Home (desktop only): 280 px, photo 190 px, live pill, primary button. */
export function PilotCard({ lang }: { lang: Lang }) {
  const card = home.pilotCard;

  return (
    <Link
      href={card.href}
      className="flex w-[280px] shrink-0 flex-col items-start overflow-hidden rounded-md border border-cream-500 bg-surface shadow-rest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
    >
      <div className="relative flex h-[190px] w-full items-start overflow-hidden pt-3 pl-3">
        <Image
          src="/assets/images/ernakulam-fishing-nets.jpg"
          alt={card.photoAlt[lang]}
          fill
          sizes="280px"
          className="pointer-events-none object-cover"
        />
        <span className="relative flex shrink-0 items-center gap-2 overflow-hidden rounded-pill border border-cream-500 bg-surface px-3 py-1.5">
          <Image src="/assets/icons/live-dot.svg" alt="" width={10} height={10} unoptimized />
          <span className="t-strong whitespace-nowrap text-ink">{card.badge[lang]}</span>
        </span>
      </div>

      <div className="flex w-full flex-col items-start gap-2 overflow-hidden p-4 text-left">
        <p className="t-h2 w-full text-done">{card.name[lang]}</p>
        <p className="t-body w-full text-body">{card.summary[lang]}</p>
        {/* Figma "Button" (34:14), Primary */}
        <span className="flex h-[46px] w-full shrink-0 items-center justify-center gap-2 rounded-pill bg-inverse px-5">
          <span className="t-strong whitespace-nowrap text-on-inverse">{card.cta[lang]}</span>
          <Image src="/assets/icons/arrow.svg" alt="" width={16} height={16} unoptimized className="shrink-0" />
        </span>
        <p className="t-caption w-full text-muted">{card.photoCredit[lang]}</p>
      </div>
    </Link>
  );
}
