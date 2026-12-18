import { ItemGroup, ScrollArea } from "@/components/ui";
import { cn } from "@/lib/utils";
import { PlaceRow } from "./PlaceRow";
import type { PlaceRowsProps } from "./district.types";

/** The rows of a panel. With scroll: one sideways strip of cards on a phone, a two-column grid on desktop. */
export function PlaceRows({ lang, places, term, scroll = false }: PlaceRowsProps) {
  const rows = (
    <ItemGroup
      className={cn(
        "gap-2.5",
        scroll && "w-max flex-row pb-3 desk:grid desk:w-full desk:grid-cols-2 desk:pb-0",
      )}
    >
      {places.map((place) => (
        <div key={place.slug} role="listitem" className={cn(scroll && "w-64 desk:w-auto")}>
          <PlaceRow lang={lang} place={place} term={term} className="h-full" />
        </div>
      ))}
    </ItemGroup>
  );

  if (!scroll) return rows;
  return <ScrollArea orientation="horizontal">{rows}</ScrollArea>;
}
