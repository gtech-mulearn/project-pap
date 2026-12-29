import Link from "next/link";
import type { PartyRef } from "@/data/parties";
import type { Lang } from "@/lib/i18n";
import { PartyChip } from "@/components/ui/PartyChip";
import { ChevIcon } from "@/components/ui/ChevIcon";
import { AvatarPhoto } from "@/components/ui/AvatarPhoto";

type PersonRowProps = {
  lang: Lang;
  href: string;
  initials: string;
  party: PartyRef;
  label: string;
  name: string;
  role: string;
  /** Portrait URL (API `person.photo`). Without one, or if it fails to load, the initials show. */
  photo?: string | null;
  className?: string;
};

/**
 * Figma "Person row" (46:87): a representative. Initials on a highlight disc with the same neutral ring for every party; the
 * API's portrait covers them inside the same ring when there is one.
 */
export function PersonRow({ lang, href, initials, party, label, name, role, photo, className = "" }: PersonRowProps) {
  return (
    <Link
      href={href}
      className={`flex items-start gap-3 rounded-lg border border-line-soft bg-surface p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label ${className}`}
    >
      <span
        aria-hidden
        className="font-latin relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-pill border-3 border-party-ind bg-highlight text-[13px] leading-[16px] font-extrabold tracking-[0.9px] whitespace-nowrap text-ink uppercase"
      >
        {initials}
        {photo && <AvatarPhoto src={photo} />}
      </span>
      {/* break-word as in Figma: a word wider than the column (long ML names in 07's four-across cards) breaks
          between letters instead of being clipped; text that fits wraps exactly as before. */}
      <div className="flex min-w-px flex-1 flex-col items-start gap-1 overflow-hidden text-left [overflow-wrap:break-word]">
        <p className="t-label w-full text-label">{label}</p>
        <p className="t-strong w-full text-ink">{name}</p>
        <p className="t-caption w-full text-muted-foreground">{role}</p>
        <PartyChip lang={lang} party={party} />
      </div>
      <ChevIcon direction="right" />
    </Link>
  );
}
