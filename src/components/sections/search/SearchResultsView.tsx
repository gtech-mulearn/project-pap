"use client";

import Image from "next/image";
import { useState } from "react";
import { PageCrumbs } from "@/components/navigation";
import { SearchBox } from "@/components/search";
import { LinkRow, PersonRow, PlaceFootnote } from "@/components/sections/places";
import { Glyph } from "@/components/art/Glyph";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui";
import { searchCopy, type SearchCounts, type SearchRecord } from "@/data/search";
import { localePath, t, type Lang } from "@/lib/i18n";
import type { SearchResultsViewProps } from "./search.types";

const KINDS = ["person", "place", "party", "promise", "project", "source"] as const;
type Kind = (typeof KINDS)[number];
const ALL = "all";

/** "2 people, 3 places, 2 projects" (empty kinds left out). */
function parts(groups: [Kind, SearchRecord[]][], counts: SearchCounts, lang: Lang) {
  return groups.map(([kind]) => `${counts[kind]} ${searchCopy.nouns[kind][lang][counts[kind] === 1 ? 0 : 1]}`).join(", ");
}

/** "10 results: 9 people, 1 source record"; without results, only that there are none (#237). */
function countLine(lang: Lang, total: number, found: string) {
  if (total === 0) return t(lang, "search.count_none");
  return t(lang, total === 1 ? "search.count_one" : "search.count", { count: total, parts: found });
}

/** A result row: people as person rows (02 PersonRow), the rest as a.row with the query marked in the title. */
function ResultRow({ lang, row, query }: { lang: Lang; row: SearchRecord; query: string }) {
  if (row.kind === "person") {
    const { href, initials, photo, party, label, title, caption } = row;
    return <PersonRow lang={lang} person={{ href, initials, photo, party, label, name: title, role: caption }} className="h-full" />;
  }
  // Figma 03 gives every place the pin and a project the building.
  const icon = row.kind === "place" ? "pin" : row.kind === "project" ? "building" : row.icon;
  return <LinkRow lang={lang} row={{ ...row, icon }} mark={query} className="h-full" />;
}

/**
 * Desktop and Phone · 03 Search results (Figma 595:40182, 595:40531; ML 595:40883, 595:41216) and 03b no match
 * (595:42936, 595:43142): the query in the box, "Results for …", a count, kind chips that filter the list in place,
 * then one block per kind. People, places, parties, promises, projects and source records, in the API's order.
 */
export function SearchResultsView({ lang, query, results, counts, tooShort, message }: SearchResultsViewProps) {
  const [shown, setShown] = useState<string>(ALL);
  const groups = KINDS.map((kind) => [kind, results.filter((r) => r.kind === kind)] as [Kind, SearchRecord[]]).filter(
    ([, rows]) => rows.length > 0,
  );
  const total = groups.reduce((sum, [kind]) => sum + counts[kind], 0);
  const visible = shown === ALL ? groups : groups.filter(([kind]) => kind === shown);

  return (
    <div className="mx-auto box-content max-w-page px-5 pt-6 desk:px-4 desk:pt-12">
      <PageCrumbs lang={lang} crumbs={[{ label: t(lang, "records.home"), href: localePath(lang, "/") }, { label: t(lang, "search.crumb") }]} />
      <SearchBox lang={lang} examples={[]} initialQuery={query} className="mt-4 max-w-135" />

      <h1 className="mt-3 flex flex-wrap items-center gap-x-1.5 text-list-title-phone leading-tight font-bold desk:text-list-title">
        {t(lang, "search.title", { q: query })}
        <Glyph name="pookalam" size={50} className="size-11 desk:size-12.5" />
      </h1>
      <p className="mt-1 text-body text-muted-foreground">
        {tooShort ? t(lang, "search.tooShort") : countLine(lang, total, parts(groups, counts, lang))}
      </p>

      {!tooShort && (
        <ToggleGroup
          type="single"
          variant="chip"
          size="chip"
          value={shown}
          onValueChange={(value) => value && setShown(value)}
          aria-label={t(lang, "search.filterLabel")}
          className="mt-6 flex-wrap gap-2.5"
        >
          <ToggleGroupItem value={ALL}>{t(lang, "search.chip.all", { count: total })}</ToggleGroupItem>
          {groups.map(([kind]) => (
            <ToggleGroupItem key={kind} value={kind}>
              {t(lang, `search.chip.${kind}`, { count: counts[kind] })}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}

      {!tooShort && results.length === 0 && (
        <div className="relative mt-20 max-w-160 border-2 border-dashed border-border bg-card px-6 py-5.5">
          {/* Figma Glyph/maveli_laugh, 96x96, perched on the card's top left. */}
          <Image
            src="/art/glyphs/maveli-laugh.svg"
            alt=""
            aria-hidden="true"
            width={96}
            height={96}
            unoptimized
            className="pointer-events-none absolute -top-18.5 left-4.5 size-24"
          />
          <span className="absolute -top-3 left-30 rounded-full bg-background px-2 text-xs font-bold text-emphasis">
            {t(lang, "search.noMatch.caption")}
          </span>
          <p className="text-body">{message?.[lang] || t(lang, "search.noMatch.body")}</p>
        </div>
      )}

      {visible.length > 0 && (
        <div className="mt-5 flex flex-col gap-5">
          {visible.map(([kind, rows]) => (
            <section key={kind} aria-labelledby={`results-${kind}`} className="flex flex-col gap-3.5">
              <h2 id={`results-${kind}`} className="flex items-center gap-1 text-panel-title font-bold">
                {t(lang, `search.block.${kind}`)}
                {kind === "person" && <Glyph name="kathakali" size={40} className="-my-2" />}
              </h2>
              {counts[kind] > rows.length && (
                <p className="text-row-meta text-muted-foreground">{t(lang, "search.shown", { shown: rows.length, total: counts[kind] })}</p>
              )}
              <ul className="grid gap-2.5 desk:grid-cols-2">
                {rows.map((row) => (
                  <li key={row.id}>
                    <ResultRow lang={lang} row={row} query={query} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <PlaceFootnote lang={lang} />
    </div>
  );
}
