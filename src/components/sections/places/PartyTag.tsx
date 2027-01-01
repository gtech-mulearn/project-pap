import { PartyName } from "@/components/badges/PartyName";
import { cn } from "@/lib/utils";
import type { PartyTagProps } from "./places.types";

/** Figma chip.party: the party's short name, in the same neutral style for every party. */
export function PartyTag({ lang, party, className }: PartyTagProps) {
  return (
    <span
      className={cn(
        "inline-flex min-h-6.25 max-w-32 min-w-9 shrink-0 items-center justify-center rounded-sm bg-party-none px-2 py-0.5 text-center text-xs wrap-anywhere font-bold text-party-none-foreground",
        className,
      )}
    >
      <PartyName lang={lang} party={party} />
    </span>
  );
}
