import Link from "next/link";
import type { ReactNode } from "react";
import { BallotIcon, CorporationIcon, PinIcon } from "@/components/icons";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui";
import { placeMeta, placePath } from "@/lib/district";
import { localePath, t } from "@/lib/i18n";
import type { PlaceKind } from "@/lib/mock-data.types";
import type { PlaceRowProps } from "./district.types";

const ICON: Record<PlaceKind, ReactNode> = {
  lokSabha: <BallotIcon className="size-9.5" />,
  assembly: <PinIcon className="size-5" />,
  corporation: <CorporationIcon className="size-9.5" />,
};

/** Figma a.row: one place, with its icon chip, member and a "›"; opens the place's page. */
export function PlaceRow({ lang, place, className }: PlaceRowProps) {
  return (
    <Item asChild variant="row" size="row" className={className}>
      <Link href={localePath(lang, placePath(place))}>
        <ItemMedia variant="chip">{ICON[place.kind]}</ItemMedia>
        <ItemContent>
          <ItemTitle>{t(lang, place.nameKey)}</ItemTitle>
          <ItemDescription>{placeMeta(place, lang)}</ItemDescription>
        </ItemContent>
        <ItemActions aria-hidden="true" className="text-row-title text-emphasis">
          ›
        </ItemActions>
      </Link>
    </Item>
  );
}
