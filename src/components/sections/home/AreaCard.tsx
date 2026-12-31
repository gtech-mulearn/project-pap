"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Button, Card } from "@/components/ui";
import { localize } from "@/lib/api/format";
import { localePath, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { AreaCardProps } from "./home.types";
import { ERNAKULAM, listedPlaces, placeName } from "@/lib/map-steps";

/** A long name goes on to a second line in the narrow card. */
const WRAPS = "h-auto min-h-11 px-3 py-2 text-center leading-tight whitespace-normal";

/** With the opened map: the way back up, the place's name and page, and what is inside it, for those who cannot use the map. */
export function AreaCard({ lang, steps, shapes, shared, state, notice, picked, onBack, onSelect, onRetry, className }: AreaCardProps) {
  const here = steps[steps.length - 1];
  const title = useRef<HTMLHeadingElement>(null);
  // The button that was pressed is gone: the new place's name takes the focus, and is read out.
  useEffect(() => title.current?.focus({ preventScroll: true }), [here.id]);

  return (
    <Card tone="raised" className={cn("gap-2 overflow-y-auto p-4", className)}>
      <nav aria-label={t(lang, "map.path")}>
        <ol className="flex flex-wrap items-center gap-x-1 text-row-meta text-muted-foreground">
          {[t(lang, "place.kerala"), ...steps.slice(0, -1).map((step) => step.name[lang])].map((name, i) => (
            <li key={i} className="flex items-center gap-x-1">
              <Button variant="link" className="h-auto min-h-6 px-0 text-row-meta whitespace-normal" onClick={() => onBack(i)}>
                {name}
              </Button>
              <span aria-hidden="true">›</span>
            </li>
          ))}
        </ol>
      </nav>
      <h2 ref={title} tabIndex={-1} className="text-row-title outline-none">
        {here.name[lang]}
      </h2>
      {here.path && (
        <Button asChild size="wide" className={WRAPS}>
          <Link href={localePath(lang, here.path)} prefetch={false}>
            {here.inside === null
              ? t(lang, "map.openWard")
              : t(lang, here === ERNAKULAM ? "district.explore" : "map.open", { name: here.name[lang] })}
          </Link>
        </Button>
      )}
      {state === "loading" && <p role="status" className="text-note text-muted-foreground">{t(lang, "reader.loading")}</p>}
      {state === "failed" && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-note">
          {t(lang, "map.failed")}
          <Button variant="outline" size="back" onClick={onRetry}>
            {t(lang, "reader.retry")}
          </Button>
        </div>
      )}
      {shared && here.inside && (
        <p className="text-row-meta">
          {t(lang, "map.shared", { name: here.name[lang], count: shared.count })}
          {shared.only && ` ${t(lang, "map.sharedWards", { seat: shared.only[lang] })}`}
        </p>
      )}
      {state === "ready" && shapes && here.inside && (
        <ul className="grid grid-cols-2 gap-2 desk:grid-cols-1">
          {listedPlaces(shapes).map((place) => (
            <li key={place.id} className="flex">
              <Button aria-current={place.id === picked || undefined} variant="outline" size="wide" className={cn(WRAPS, "flex-col gap-0 aria-current:bg-accent")} onClick={() => onSelect(place)}>
                {placeName(place)[lang]}
                {!place.hasShape && <span className="text-row-meta font-normal text-muted-foreground">{t(lang, "map.noShape")}</span>}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {here.inside && here.inside !== "ward" && <p className="text-row-meta">{t(lang, "map.hint")}</p>}
      {here === ERNAKULAM && <p className="text-row-meta text-muted-foreground">{t(lang, "map.rest")}</p>}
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
    </Card>
  );
}
