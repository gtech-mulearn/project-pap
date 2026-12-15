"use client";

import { Glyph } from "@/components/art";
import { RECORD_STATUS, RECORD_STATUS_ORDER } from "@/components/badges";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { PromiseStatusBarProps } from "./people.types";

/**
 * Figma div.sbarw and div.legend (13b): one bar split by status, and its legend. Tapping a colour, in the bar or the
 * legend, shows only those promises; tapping it again shows all. The legend is the keyboard and screen reader control;
 * the bar repeats it for pointer users.
 */
export function PromiseStatusBar({ lang, counts, filter, onFilter }: PromiseStatusBarProps) {
  const shown = RECORD_STATUS_ORDER.filter((status) => counts[status]);
  const toggle = (status: string) => onFilter(filter === status ? null : (status as typeof filter));

  return (
    <div className="flex flex-col gap-3.5">
      <div className="relative">
        <Glyph name="sadya" size={96} height={58} className="absolute -top-12.5 right-2 h-14.5 w-24" />
        <div aria-hidden="true" className="relative flex h-13.5 overflow-hidden rounded-md border-2 border-border shadow-hard-m">
          {shown.map((status) => (
            <button
              key={status}
              type="button"
              tabIndex={-1}
              onClick={() => toggle(status)}
              className={cn(
                "flex min-w-8 basis-0 cursor-pointer items-center justify-center border-l-2 border-border text-panel-title first:border-l-0",
                RECORD_STATUS[status].bar,
                filter && filter !== status && "opacity-40",
              )}
              // The segment's share of the bar is data (its promise count), so it is set inline.
              style={{ flexGrow: counts[status] }}
            >
              {counts[status]}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <ToggleGroup
          type="single"
          variant="legend"
          size="legend"
          value={filter ?? ""}
          onValueChange={(value) => onFilter(value ? (value as typeof filter) : null)}
          aria-label={t(lang, "person.promise_filter_label")}
          className="flex-wrap gap-x-4 gap-y-1"
        >
          {shown.map((status) => (
            <ToggleGroupItem key={status} value={status}>
              <span aria-hidden="true" className={cn("size-3.5 rounded-bar border border-border", RECORD_STATUS[status].bar)} />
              {t(lang, RECORD_STATUS[status].label)} {counts[status]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <span className="text-note text-muted-foreground">{t(lang, "mla.tap_a_colour_to_filter")}</span>
      </div>
    </div>
  );
}
