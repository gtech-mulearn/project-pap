import { partyStyle } from "@/data/parties";
import { cn } from "@/lib/utils";
import type { PartyTagProps } from "./places.types";

/** Figma party chip colours; any other party shows its short name on the neutral chip. */
const TONE: Partial<Record<string, string>> = {
  INC: "bg-party-blue text-primary-foreground",
  IUML: "bg-party-blue text-primary-foreground",
  "CPI(M)": "bg-party-red text-primary-foreground",
  BJP: "bg-party-saffron text-foreground",
};

/** Figma chip.party: the party's short name on its colour. */
export function PartyTag({ party, className }: PartyTagProps) {
  const short = partyStyle(party).short;
  return (
    <span
      className={cn(
        "inline-flex h-6.25 min-w-9 shrink-0 items-center justify-center rounded-sm px-2 text-xs font-bold",
        TONE[short] ?? "bg-party-neutral text-foreground",
        className,
      )}
    >
      {short}
    </span>
  );
}
