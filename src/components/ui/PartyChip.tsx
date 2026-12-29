import type { PartyRef } from "@/data/parties";
import { PartyName } from "@/components/ui/PartyName";
import type { Lang } from "@/lib/i18n";

/** Figma "Party chip" (34:66): neutral dot + short name, the same for every party. Party is data, never decoration. */
export function PartyChip({ lang, party }: { lang: Lang; party: PartyRef }) {
  return (
    <span className="flex min-h-9 max-w-48 min-w-20 shrink-0 items-center justify-center gap-2 rounded-pill border border-line-mid bg-surface pr-3.5 pl-2.5">
      <span aria-hidden className="size-3 shrink-0 rounded-pill bg-party-ind" />
      <span className="font-latin text-[14px] leading-[20px] text-center font-bold text-ink">
        <PartyName lang={lang} party={party} />
      </span>
    </span>
  );
}
