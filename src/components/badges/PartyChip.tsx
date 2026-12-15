import { Badge } from "@/components/ui";
import { partyColour } from "@/lib/party";
import type { Alliance } from "@/lib/party";
import { cn } from "@/lib/utils";
import type { PartyChipProps } from "./badges.types";

const ALLIANCE_CLASS: Record<Alliance, string> = {
  LDF: "bg-party-ldf text-party-ldf-foreground",
  UDF: "bg-party-udf text-party-udf-foreground",
  NDA: "bg-party-nda text-party-nda-foreground",
  NONE: "bg-party-none text-party-none-foreground",
};

/** Figma V6/Party chip (34:66): the party's short name, filled with its alliance colour. Never translated. */
export function PartyChip({ party, className }: PartyChipProps) {
  const colour = partyColour(party);
  if (colour.kind === "alliance") {
    return (
      <Badge variant="party" className={cn(ALLIANCE_CLASS[colour.alliance], className)}>
        {party}
      </Badge>
    );
  }
  // A party with no alliance: its automatic colour is data, so it is set inline.
  return (
    <Badge
      variant="party"
      className={cn(colour.text === "white" ? "text-primary-foreground" : "text-foreground", className)}
      style={{ backgroundColor: colour.fill }}
    >
      {party}
    </Badge>
  );
}
