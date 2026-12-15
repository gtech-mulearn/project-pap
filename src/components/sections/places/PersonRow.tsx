import Link from "next/link";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui";
import { v6Href } from "@/lib/district";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { PartyTag } from "./PartyTag";
import type { PersonRowProps } from "./places.types";

/** Figma person row: the office avatar, the name, the office and place, and the party chip. Opens the person's page. */
export function PersonRow({ lang, person, className }: PersonRowProps) {
  return (
    <Item asChild variant="row" size="row" className={cn("rounded-tile", className)}>
      <Link href={v6Href(lang, person.href)}>
        <Avatar text={person.initials} photo={person.photo} />
        <ItemContent>
          <ItemTitle>{person.name[lang]}</ItemTitle>
          <ItemDescription>{person.role[lang]}</ItemDescription>
        </ItemContent>
        <ItemActions>
          <PartyTag party={person.party} />
        </ItemActions>
      </Link>
    </Item>
  );
}
