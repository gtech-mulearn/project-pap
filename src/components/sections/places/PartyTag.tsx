import { partyStyle } from "@/data/parties";
import { partyColour, type Alliance } from "@/lib/party";
import { cn } from "@/lib/utils";
import type { PartyTagProps } from "./places.types";

const ALLIANCE_CLASS: Record<Alliance, string> = {
  LDF: "bg-party-ldf text-party-ldf-foreground",
  UDF: "bg-party-udf text-party-udf-foreground",
  NDA: "bg-party-nda text-party-nda-foreground",
  NONE: "bg-party-none text-party-none-foreground",
};

/** Figma chip.party: the party's short name on its colour from party-colours.json (alliance, else automatic). */
export function PartyTag({ party, className }: PartyTagProps) {
  const short = partyStyle(party).short;
  // "—" is a party not recorded: the neutral chip, never a colour.
  const colour = short === "—" ? ({ kind: "alliance", alliance: "NONE" } as const) : partyColour(short);
  return (
    <span
      className={cn(
        "inline-flex h-6.25 min-w-9 shrink-0 items-center justify-center rounded-sm px-2 text-xs font-bold",
        colour.kind === "alliance"
          ? ALLIANCE_CLASS[colour.alliance]
          : colour.text === "white"
            ? "text-primary-foreground"
            : "text-foreground",
        className,
      )}
      style={colour.kind === "auto" ? { backgroundColor: colour.fill } : undefined}
    >
      {short}
    </span>
  );
}
