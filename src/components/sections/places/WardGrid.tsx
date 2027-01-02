"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Input, Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { Glyph } from "@/components/art/Glyph";
import type { WardGridProps } from "./places.types";

/**
 * Figma 07/09 wards block: a search box, a tile per ward and a row for the chosen ward.
 * Typing keeps the wards whose number or member matches; the chosen tile turns pink and its row opens the ward.
 */
export function WardGrid({ tiles, avatar, searchLabel, placeholder, noMatch }: WardGridProps) {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<number | null>(null);

  const needle = query.trim().toLowerCase();
  const shown = needle
    ? tiles.filter((tile) => String(tile.number) === needle || `${tile.label} ${tile.caption}`.toLowerCase().includes(needle))
    : tiles;
  const chosen = shown.find((tile) => tile.number === picked) ?? shown[0];

  return (
    <div className="flex flex-col gap-4">
      <label htmlFor={inputId} className="sr-only">
        {searchLabel}
      </label>
      <Input
        id={inputId}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={placeholder}
        className="h-11.5 desk:max-w-130"
      />
      {shown.length === 0 ? (
        <p role="status" className="text-note text-muted-foreground">
          {noMatch.replace("{query}", query.trim())}
        </p>
      ) : (
        <>
          <ul className="mt-2 grid grid-cols-6 gap-2 desk:grid-cols-15">
            {shown.map((tile) => {
              const active = tile === chosen;
              return (
                <li key={tile.number} className="relative">
                  {active && (
                    <Glyph name="elathalam" size={40} className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2" />
                  )}
                  {/* A link, not a button, so every ward is reachable by following links (issue #66); pointing or
                      focusing previews it in the row below. */}
                  <Link
                    href={tile.href}
                    aria-label={tile.label}
                    onMouseEnter={() => setPicked(tile.number)}
                    onFocus={() => setPicked(tile.number)}
                    className={cn(
                      "flex h-11.5 w-full items-center justify-center rounded-sm border-2 border-border text-row-title",
                      active ? "bg-selected text-primary-foreground" : "bg-card hover:bg-accent",
                    )}
                  >
                    {tile.number}
                  </Link>
                </li>
              );
            })}
          </ul>
          {chosen && (
            <Item asChild variant="row" size="row" className="rounded-tile">
              <Link href={chosen.href}>
                <Avatar text={avatar} name="" />
                <ItemContent>
                  <ItemTitle>{chosen.label}</ItemTitle>
                  <ItemDescription>{chosen.caption}</ItemDescription>
                </ItemContent>
                <ItemActions aria-hidden="true" className="text-row-title text-emphasis">
                  ›
                </ItemActions>
              </Link>
            </Item>
          )}
        </>
      )}
    </div>
  );
}
