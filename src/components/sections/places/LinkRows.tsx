import Link from "next/link";
import type { ReactNode } from "react";
import { BallotIcon, CorporationIcon, PinIcon } from "@/components/icons";
import type { TileIconName } from "@/data/icons.types";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle, ScrollArea } from "@/components/ui";
import { Marked } from "@/components/search/SearchSuggestions";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { v6Href } from "@/lib/district";
import { textLang } from "@/lib/text";
import type { LinkRowProps, LinkRowsProps } from "./places.types";

const pin = <PinIcon className="size-5" />;
const building = <CorporationIcon className="size-9.5" />;

/** The V6 icon for an API row icon: places get the pin, bodies and funds the building, works the ballot box. */
const ICON: Partial<Record<TileIconName, ReactNode>> = { pin, building, rupee: building };

/** Figma a.row: an icon chip, a title, a caption and "›"; opens the row's page. `mark`: the search query, marked in the title (03). */
export function LinkRow({ lang, row, mark, className }: LinkRowProps) {
  return (
    <Item asChild variant="row" size="row" className={className}>
      <Link href={v6Href(lang, row.href)}>
        <ItemMedia variant="chip">{ICON[row.icon] ?? <BallotIcon className="size-9.5" />}</ItemMedia>
        <ItemContent>
          <ItemTitle lang={textLang(row.title[lang], lang)}>
            {mark ? <Marked text={row.title[lang]} query={mark} /> : row.title[lang]}
            {row.awaiting && <> <VerifyMark lang={lang} /></>}
          </ItemTitle>
          <ItemDescription lang={textLang(row.caption[lang], lang)}>{row.caption[lang]}</ItemDescription>
        </ItemContent>
        <ItemActions aria-hidden="true" className="text-row-title text-emphasis">
          ›
        </ItemActions>
      </Link>
    </Item>
  );
}

/**
 * Figma a.row list: each row an icon chip, a title, a caption and "›". A two-column grid on desktop; on a phone,
 * one sideways strip (as the district page's rows).
 */
export function LinkRows({ lang, rows, className }: LinkRowsProps) {
  return (
    <ScrollArea orientation="horizontal" className={className}>
      <ItemGroup className="w-max flex-row gap-2.5 pb-3 desk:grid desk:w-full desk:grid-cols-2 desk:pb-0">
        {rows.map((row) => (
          <div key={row.id} role="listitem" className="w-64 desk:w-auto">
            <LinkRow lang={lang} row={row} className="h-full" />
          </div>
        ))}
      </ItemGroup>
    </ScrollArea>
  );
}
