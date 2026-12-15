"use client";

import { useId } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui";
import { t } from "@/lib/i18n";
import { TERMS } from "@/lib/mock-data";
import type { TermGroupProps } from "./district.types";

/** Figma div.tmenu group: a small heading and its terms; the chosen one is an ink pill. */
export function TermGroup({ lang, group, value, onValueChange }: TermGroupProps) {
  const id = useId();
  const options = TERMS.filter((term) => term.group === group);

  function choose(next: string) {
    const term = options.find((option) => option.id === next);
    if (term) onValueChange(term.id);
  }

  return (
    <div className="mt-4.5">
      <p id={id} className="text-caption font-bold text-emphasis uppercase">
        {t(lang, `terms.group.${group}`)}
      </p>
      <ToggleGroup
        type="single"
        variant="option"
        size="option"
        value={value}
        onValueChange={choose}
        aria-labelledby={id}
        className="mt-2 w-full flex-col gap-0.5"
      >
        {options.map((term) => (
          <ToggleGroupItem key={term.id} value={term.id}>
            {t(lang, `term.${term.id}.long`)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
