"use client";

import { PromiseRow } from "@/components/rows";
import { CaretIcon } from "@/components/icons";
import { Button, Card, Label, ToggleGroup, ToggleGroupItem, inputVariants } from "@/components/ui";
import { langsOf, noneInLang, pick } from "@/lib/api/format";
import type { LangMap } from "@/lib/api/types";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { PromiseGlyph, PromiseStatusBar } from "./PromiseStatusBar";
import type { PersonPromisePage } from "@/lib/person";
import type { ManifestoSectionProps } from "./people.types";

/** The topic and place filters, as native selects like Browse's. The place one shows only once promises name the seat. */
function PromiseSelects({ lang, promises, filters, onFilters }: Pick<ManifestoSectionProps, "lang" | "filters" | "onFilters"> & { promises: PersonPromisePage }) {
  const { topics, place } = promises;
  const selects = [
    { name: "topic" as const, options: topics.map(({ code, label }) => ({ code, label })) },
    { name: "place" as const, options: place ? [{ code: place.code, label: place.name }] : [] },
  ].filter(({ options }) => options.length > 0);
  if (selects.length === 0) return null;

  return (
    <div role="group" aria-label={t(lang, "browse.filters")} className="mt-6 grid gap-3.5 min-[560px]:grid-cols-2 desk:max-w-184">
      {selects.map(({ name, options }) => (
        <div key={name} className="min-w-0">
          <Label htmlFor={`promises-${name}`} className="mb-2 text-chip font-bold">
            {t(lang, `browse.${name}`)}
          </Label>
          <div className="relative">
            <select
              id={`promises-${name}`}
              value={filters[name] ?? ""}
              onChange={(event) => onFilters({ [name]: event.target.value || null })}
              className={cn(inputVariants(), "cursor-pointer appearance-none truncate pr-9 hover:bg-accent focus-visible:focus-ring")}
            >
              <option value="">{t(lang, `browse.all_${name}`)}</option>
              {options.map(({ code, label }) => (
                <option key={code} value={code}>
                  {pick(label, lang)}
                </option>
              ))}
            </select>
            <CaretIcon className="pointer-events-none absolute top-1/2 right-4 w-2.5 -translate-y-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Figma 13b and 14b div#tabp: the promises of one election term, split by status, then the list. An MP's summary
 * names the seat ("18 promises for Ernakulam"); an MLA's counts the completed ones. The list comes a page at a time
 * (PersonManifestoView keeps the filters in the address), so the counts are the API's, not the rows loaded.
 */
export function ManifestoSection({ lang, person, promises, filters, onFilters, onMore, loading, loadingMore }: ManifestoSectionProps) {
  const counts = promises?.counts ?? {};
  const filter = filters.status;
  const total = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);

  if (!person.promisesAdded || !promises || (total === 0 && !filters.topic && !filters.place)) {
    return (
      <Card tone="line" className="relative mt-16 px-4 py-3.5">
        <PromiseGlyph level={person.level} />
        <p className="text-note text-muted-foreground">{t(lang, "person.promises_not_added")}</p>
      </Card>
    );
  }

  const { years, year, term, items } = promises;
  // A front's or party's manifesto is not the person's own: say whose it is, once when the whole term is from one
  // manifesto's issuer, else on each promise. Read from the term's manifestos, as the list holds only the pages loaded.
  const stoodOn = (front: LangMap | null | undefined) =>
    front ? t(lang, "person.stood_on_front_manifesto", { front: pick(front, lang) ?? "" }) : null;
  const lines = new Set(term.filter((m) => Object.values(m.counts).some((n) => n)).map((m) => stoodOn(m.front)));
  const termLine = lines.size === 1 ? [...lines][0] : null;

  const noMatch = (
    <div role="status" className="mt-6 flex flex-col items-start gap-3">
      <p className="text-note text-muted-foreground">{t(lang, "browse.none")}</p>
      <Button
        variant="outline"
        onClick={() => {
          onFilters({ topic: null, place: null, status: null });
          document.getElementById("promises-topic")?.focus(); // this button goes away
        }}
      >
        {t(lang, "browse.clear")}
      </Button>
    </div>
  );

  return (
    <div className="mt-5 flex flex-col" aria-busy={loading}>
      {years.length > 0 && (
        <ToggleGroup
          type="single"
          variant="chip"
          size="chip"
          value={String(year)}
          onValueChange={(value) => {
            // A topic or status of one term may not be in another.
            if (value) onFilters({ year: Number(value), topic: null, place: null, status: null });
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

      <PromiseSelects lang={lang} promises={promises} filters={filters} onFilters={onFilters} />

      {total === 0 ? (
        noMatch
      ) : (
        <>
          {termLine && <p className="mt-6 text-row-meta text-muted-foreground">{termLine}</p>}
          <h2 className={termLine ? "mt-1 text-section-heading" : "mt-6 text-section-heading"}>
            {person.level === "mp"
              ? t(lang, total === 1 ? "person.promises_for_seat_one" : "person.promises_for_seat", {
                  count: total,
                  seat: pick(person.seat.name, lang) ?? "",
                })
              : t(lang, total === 1 ? "person.promises_summary_one" : "person.promises_summary", {
                  count: total,
                  done: counts.completed ?? 0,
                })}
          </h2>
          <div className="mt-12.5">
            <PromiseStatusBar lang={lang} counts={counts} filter={filter} onFilter={(status) => onFilters({ status })} level={person.level} />
          </div>
          <p className="mt-4 text-note text-muted-foreground">{t(lang, "mla.a_status_changes_only_when_an")}</p>

          <section aria-labelledby="promises" className="mt-8 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <h3 id="promises" className="text-section-heading">
                {t(lang, "why.promises")}
              </h3>
              {filter && (
                <Button variant="link" className="h-auto p-0 text-row-title text-emphasis" onClick={() => onFilters({ status: null })}>
                  {t(lang, "person.all_count", { count: total })}
                </Button>
              )}
            </div>
            {items.length === 0 && noMatch}
            {noneInLang(items.map((item) => langsOf(item.title)), lang) && (
              <p className="text-note text-muted-foreground">{t(lang, "person.promises_untranslated")}</p>
            )}
            <ul className="flex flex-col gap-2.5">
              {items.map((item) => (
                <li key={item.id}>
                  {lines.size > 1 && item.front && (
                    <p className="mb-1 text-row-meta text-muted-foreground">{stoodOn(item.front)}</p>
                  )}
                  <PromiseRow lang={lang} promise={item} href={localePath(lang, routes.promise(person.id, item.id))} />
                </li>
              ))}
            </ul>
            {onMore && (
              <Button variant="outline" className="self-center" onClick={onMore} disabled={loading || loadingMore}>
                {t(lang, "reader.messages.more")}
              </Button>
            )}
          </section>
        </>
      )}
    </div>
  );
}
