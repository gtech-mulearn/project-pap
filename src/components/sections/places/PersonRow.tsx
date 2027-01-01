import Link from "next/link";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { v6Href } from "@/lib/district";
import { textLang } from "@/lib/text";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { PartyTag } from "./PartyTag";
import type { PersonRowProps } from "./places.types";

/**
 * Figma person row: the initials or photo, the name, the office and place, and the party chip. Opens the person's page.
 * "Party not on record" and "Party name not added yet" are too long to stand beside a name on a phone: below it instead.
 * `former`: someone from an earlier term (05p), on a white avatar.
 */
export function PersonRow({ lang, person, former = false, className }: PersonRowProps) {
  const { status } = person.party;
  const longLabel = status === "not_on_record" || status === "name_not_added";
  const party = (
    <ItemActions>
      <PartyTag lang={lang} party={person.party} />
      {person.partyAwaiting && <VerifyMark lang={lang} />}
    </ItemActions>
  );
  return (
    <Item asChild variant="row" size="row" className={cn("rounded-tile", className)}>
      <Link href={v6Href(lang, person.href)}>
        <Avatar text={person.initials} name={person.name.en} photo={person.photo} className={former ? "bg-card" : undefined} />
        <ItemContent>
          <ItemTitle lang={textLang(person.name[lang], lang)}>{person.name[lang]}</ItemTitle>
          <ItemDescription>{person.role[lang]}</ItemDescription>
          {longLabel && party}
        </ItemContent>
        {!longLabel && party}
      </Link>
    </Item>
  );
}
