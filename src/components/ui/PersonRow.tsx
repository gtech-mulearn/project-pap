import Link from "next/link";
import { parties, type PartyId } from "@/data/parties";
import { PartyChip } from "@/components/ui/PartyChip";
import { ChevIcon } from "@/components/ui/ChevIcon";

type PersonRowProps = {
  href: string;
  initials: string;
  party: PartyId;
  label: string;
  name: string;
  role: string;
  className?: string;
};

/**
 * Figma "Person row" (46:87): a representative. Initials on a highlight disc
 * ringed in the party colour stand in until an openly licensed photo exists.
 */
export function PersonRow({ href, initials, party, label, name, role, className = "" }: PersonRowProps) {
  return (
    <Link
      href={href}
      className={`flex items-start gap-3 rounded-lg border border-line-soft bg-surface p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label ${className}`}
    >
      <span
        aria-hidden
        className="font-latin flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-pill border-3 bg-highlight text-[13px] leading-[16px] font-extrabold tracking-[0.9px] whitespace-nowrap text-ink uppercase"
        style={{ borderColor: parties[party].colour }}
      >
        {initials}
      </span>
      {/* break-word as in Figma: a word wider than the column (long ML names in 07's four-across cards) breaks
          between letters instead of being clipped; text that fits wraps exactly as before. */}
      <div className="flex min-w-px flex-1 flex-col items-start gap-1 overflow-hidden text-left [overflow-wrap:break-word]">
        <p className="t-label w-full text-label">{label}</p>
        <p className="t-strong w-full text-ink">{name}</p>
        <p className="t-caption w-full text-muted">{role}</p>
        <PartyChip party={party} />
      </div>
      <ChevIcon direction="right" />
    </Link>
  );
}
