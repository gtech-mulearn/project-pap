import { Badge } from "@/components/ui";
import { PartyName } from "@/components/ui/PartyName";
import { cn } from "@/lib/utils";
import type { PartyChipProps } from "./badges.types";

/** Figma V6/Party chip (34:66): the party's short name, in the same neutral style for every party. Never translated. */
export function PartyChip({ lang, party, className }: PartyChipProps) {
  return (
    <Badge variant="party" className={cn("bg-party-none text-party-none-foreground", className)}>
      <PartyName lang={lang} party={party} />
    </Badge>
  );
}
