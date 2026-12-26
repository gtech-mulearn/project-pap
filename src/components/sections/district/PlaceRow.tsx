import Link from "next/link";
import type { ReactNode } from "react";
import { BallotIcon, CorporationIcon, PinIcon } from "@/components/icons";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui";
import { placeMeta, placePath } from "@/lib/district";
import { localePath } from "@/lib/i18n";
import { TERM_ELECTION } from "@/lib/mock-data";
import type { PlaceKind } from "@/lib/mock-data.types";
import { withQuery } from "@/lib/routes";
import type { PlaceRowProps } from "./district.types";

const ICON: Record<PlaceKind, ReactNode> = {
  lokSabha: <BallotIcon className="size-9.5" />,
  assembly: <PinIcon className="size-5" />,
  corporation: <CorporationIcon className="size-9.5" />,
};

/** Figma a.row: one place, with its icon chip, the chosen term's member and a "›"; opens the place's page on that term. */
export function PlaceRow({ lang, place, term, className }: PlaceRowProps) {
  return (
    <Item asChild variant="row" size="row" className={className}>
      <Link href={withQuery(localePath(lang, placePath(place)), { election: TERM_ELECTION[term] })}>
        <ItemMedia variant="chip">{ICON[place.kind]}</ItemMedia>
        <ItemContent>
          <ItemTitle>
            {place.name[lang]}
            {place.nameAwaiting && <> <VerifyMark lang={lang} /></>}
          </ItemTitle>
          <ItemDescription>{placeMeta(place, lang, term)}</ItemDescription>
        </ItemContent>
        <ItemActions aria-hidden="true" className="text-row-title text-emphasis">
          ›
        </ItemActions>
      </Link>
    </Item>
  );
}
