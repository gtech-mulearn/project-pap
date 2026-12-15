import Image from "next/image";
import { partyStyle, type PartyRef } from "@/data/parties";

/** Figma "Party chip" (34:66): colour dot + short name. Party is data, never decoration. */
export function PartyChip({ party }: { party: PartyRef }) {
  const p = partyStyle(party);
  return (
    <span className="flex h-9 min-w-20 shrink-0 items-center justify-center gap-2 rounded-pill border border-line-mid bg-surface pr-3.5 pl-2.5">
      <Image src={p.dot} alt="" width={12} height={12} unoptimized />
      <span className="font-latin text-[14px] leading-[20px] font-bold whitespace-nowrap text-ink">{p.short}</span>
    </span>
  );
}
