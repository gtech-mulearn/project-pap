"use client";

import { useState } from "react";
import { PromiseRow } from "@/components/rows";
import { Button, Card, ToggleGroup, ToggleGroupItem } from "@/components/ui";
import { pick } from "@/lib/api/format";
import type { LangMap, PromiseStatus } from "@/lib/api/types";
import { localePath, t } from "@/lib/i18n";
import { countByStatus, promiseYears } from "@/lib/person/promise-summary";
import { routes } from "@/lib/routes";
import { PromiseGlyph, PromiseStatusBar } from "./PromiseStatusBar";
import type { ManifestoSectionProps } from "./people.types";

/**
 * Figma 13b and 14b div#tabp: the promises of one election term, split by status, then the list. An MP's summary
 * names the seat ("18 promises for Ernakulam"); an MLA's counts the completed ones.
 * The term and status choices are this tab's own state, so they stay in the component (not a store or the URL).
 */
export function ManifestoSection({ lang, person, promises }: ManifestoSectionProps) {
  const years = promiseYears(promises);
  const [year, setYear] = useState<number | null>(years[0] ?? null);
  const [filter, setFilter] = useState<PromiseStatus | null>(null);

  if (!person.promisesAdded || promises.length === 0) {
    return (
      <Card tone="line" className="relative mt-16 px-4 py-3.5">
        <PromiseGlyph level={person.level} />
        <p className="text-note text-muted-foreground">{t(lang, "person.promises_not_added")}</p>
      </Card>
    );
  }

  const inTerm = year === null ? promises : promises.filter((item) => item.year === year);
  const counts = countByStatus(inTerm);
  // A front's or party's manifesto is not the person's own: say whose it is, once when the whole term is from one
  // manifesto's issuer, else on each promise.
  const stoodOn = (front: LangMap | null | undefined) =>
    front ? t(lang, "person.stood_on_front_manifesto", { front: pick(front, lang) ?? "" }) : null;
  const lines = new Set(inTerm.map((item) => stoodOn(item.front)));
  const termLine = lines.size === 1 ? [...lines][0] : null;
  const listed = filter ? inTerm.filter((item) => item.status === filter) : inTerm;

  return (
    <div className="mt-5 flex flex-col">
      {years.length > 0 && (
        <ToggleGroup
          type="single"
          variant="chip"
          size="chip"
          value={String(year)}
          onValueChange={(value) => {
            if (!value) return;
            setYear(Number(value));
            setFilter(null);
          }}
          aria-label={t(lang, "person.promise_terms_label")}
          className="gap-2.5"
        >
          {years.map((item) => (
            <ToggleGroupItem key={item} value={String(item)}>
              {t(lang, String(item) === person.term?.start ? "person.term_current" : "person.term_past", { year: item })}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}

      {termLine && <p className="mt-6 text-row-meta text-muted-foreground">{termLine}</p>}
      <h2 className={termLine ? "mt-1 text-section-heading" : "mt-6 text-section-heading"}>
        {person.level === "mp"
          ? t(lang, inTerm.length === 1 ? "person.promises_for_seat_one" : "person.promises_for_seat", {
              count: inTerm.length,
              seat: pick(person.seat.name, lang) ?? "",
            })
          : t(lang, inTerm.length === 1 ? "person.promises_summary_one" : "person.promises_summary", {
              count: inTerm.length,
              done: counts.completed ?? 0,
            })}
      </h2>
      <div className="mt-12.5">
        <PromiseStatusBar lang={lang} counts={counts} filter={filter} onFilter={setFilter} level={person.level} />
      </div>
      <p className="mt-4 text-note text-muted-foreground">{t(lang, "mla.a_status_changes_only_when_an")}</p>

      <section aria-labelledby="promises" className="mt-8 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <h3 id="promises" className="text-section-heading">
            {t(lang, "why.promises")}
          </h3>
          {filter && (
            <Button variant="link" className="h-auto p-0 text-row-title text-emphasis" onClick={() => setFilter(null)}>
              {t(lang, "person.all_count", { count: inTerm.length })}
            </Button>
          )}
        </div>
        <ul className="flex flex-col gap-2.5">
          {listed.map((item) => (
            <li key={item.id}>
              {lines.size > 1 && item.front && (
                <p className="mb-1 text-row-meta text-muted-foreground">{stoodOn(item.front)}</p>
              )}
              <PromiseRow lang={lang} promise={item} href={localePath(lang, routes.promise(person.id, item.id))} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
