import { Badge } from "@/components/ui";
import { PartyName } from "./PartyName";
import { cn } from "@/lib/utils";
import type { PartyChipProps } from "./badges.types";

/** Figma V6/Party chip (34:66): the party's short name, in the same neutral style for every party. Never translated. */
export function PartyChip({ lang, party, className }: PartyChipProps) {
  return (
    <Badge variant="party" className={cn("max-w-32 rounded-sm bg-party-none text-center wrap-anywhere whitespace-normal text-party-none-foreground", className)}>
      <PartyName lang={lang} party={party} />
    </Badge>
  );
}
