"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Button, Card } from "@/components/ui";
import { localize } from "@/lib/api/format";
import { localePath, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { AreaCardProps } from "./home.types";
import { ERNAKULAM, listedPlaces, placeName, stepInto } from "@/lib/map-steps";

/** A long name goes on to a second line in the narrow card. */
const WRAPS = "h-auto min-h-11 px-3 py-2 text-center leading-tight whitespace-normal";

/** Not seen, but there for the keyboard and screen readers; it shows while the keyboard is in it. */
const QUIET = "sr-only focus-within:not-sr-only";

/**
 * With the opened map: for a place chosen on it, only the button to its page (AreaArrow moves it near the place). The rest is for
 * the keyboard and screen readers: the way back up, what is inside the opened place, and the notes on the map. With
 * nothing chosen the card is not seen, but keeps its room, so that the map stays in place. While the shapes are read,
 * only that is said; when they cannot be, the way back up is seen too.
 */
export function AreaCard({ lang, steps, shapes, shared, state, notice, picked, onBack, onSelect, onRetry, className }: AreaCardProps) {
  const opened = steps[steps.length - 1];
  const chosen = shapes?.features.find(({ properties }) => properties.id === picked)?.properties;
  const here = chosen ? stepInto(chosen, opened) : opened;
  const area = opened.inside ? opened : steps[steps.length - 2];
  const pointed = state === "ready" && !!here.path && (!!chosen || opened.inside === null);
  const shown = pointed || state !== "ready";
  const above = chosen ? steps : steps.slice(0, -1);
  const title = useRef<HTMLHeadingElement>(null);
  // The new place's name takes the focus, and is read out: the button that was pressed may be gone.
  useEffect(() => title.current?.focus({ preventScroll: true }), [here.id]);

  return (
    <Card
      data-map-card
      tone="raised"
      className={cn(
        "gap-2 overflow-y-auto p-4",
        !shown && "pointer-events-none opacity-0 has-[:is(a,button):focus-visible]:pointer-events-auto has-[:is(a,button):focus-visible]:opacity-100",
        className,
        (pointed || state === "loading") && "pointer-events-none overflow-visible border-0 bg-transparent p-0 shadow-none",
      )}
    >
      <nav aria-label={t(lang, "map.path")} className={cn(state !== "failed" && QUIET)}>
        <ol className="flex flex-wrap items-center gap-x-1 text-row-meta text-muted-foreground">
          {[t(lang, "place.kerala"), ...above.map((step) => step.name[lang])].map((name, i) => (
            <li key={i} className="flex items-center gap-x-1">
              <Button variant="link" className="h-auto min-h-6 px-0 text-row-meta whitespace-normal" onClick={() => onBack(i)}>
                {name}
              </Button>
              <span aria-hidden="true">›</span>
            </li>
          ))}
        </ol>
      </nav>
      <h2 ref={title} tabIndex={-1} className="sr-only">
        {here.name[lang]}
      </h2>
      {here.path && (
        <Button asChild size="wide" className={cn(WRAPS, pointed ? "pointer-events-auto w-fit max-w-full px-5" : QUIET)}>
          <Link data-explore={pointed || undefined} href={localePath(lang, here.path)} prefetch={false}>
            {t(lang, "district.explore", { name: here.name[lang] })}
          </Link>
        </Button>
      )}
      {state === "loading" && <p role="status" className="text-note text-muted-foreground transition-opacity delay-1000 starting:opacity-0">{t(lang, "reader.loading")}</p>}
      {state === "failed" && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-note">
          {t(lang, "map.failed")}
          <Button variant="outline" size="back" onClick={onRetry}>
            {t(lang, "reader.retry")}
          </Button>
        </div>
      )}
      <div className={cn("flex flex-col gap-2", QUIET)}>
        {shared && (
          <p className="text-row-meta">
            {t(lang, "map.shared", { name: area.name[lang], count: shared.count })}
            {shared.only && ` ${t(lang, "map.sharedWards", { seat: shared.only[lang] })}`}
          </p>
        )}
        {state === "ready" && shapes && opened.inside && (
          <ul className={cn("grid grid-cols-2 gap-2 desk:grid-cols-1", QUIET)}>
            {listedPlaces(shapes).map((place) => (
              <li key={place.id} className="flex">
                <Button variant="outline" size="wide" className={cn(WRAPS, "flex-col gap-0")} onClick={() => onSelect(place)}>
                  {placeName(place)[lang]}
                  {!place.hasShape && <span className="text-row-meta font-normal text-muted-foreground">{t(lang, "map.noShape")}</span>}
                </Button>
              </li>
            ))}
          </ul>
        )}
        {opened === ERNAKULAM && <p className="text-row-meta text-muted-foreground">{t(lang, "map.rest")}</p>}
        {shapes && shapes.features.some((f) => f.properties.provisional) && (
          <p className="text-row-meta text-muted-foreground">{localize(notice)[lang]}</p>
        )}
        {shapes && shapes.sources.length > 0 && (
          <p className="text-row-meta text-muted-foreground">
            {t(lang, "records.source")}:{" "}
            {shapes.sources.map(({ source, title: name, publisher, url }, i) => {
              const text = [localize(name)[lang], localize(publisher)[lang]].filter(Boolean).join(", ");
              return (
                <span key={source}>
                  {i > 0 && "; "}
                  {url ? <a href={url} className="underline underline-offset-4">{text}</a> : text}
                </span>
              );
            })}
          </p>
        )}
      </div>
    </Card>
  );
}
