"use client";

import { useId } from "react";
import { CaretIcon } from "@/components/icons";
import {
  Button,
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui";
import { t } from "@/lib/i18n";
import type { TermGroup as TermGroupName } from "@/lib/mock-data.types";
import { cn } from "@/lib/utils";
import { useTermStore } from "@/stores";
import { TermGroup } from "./TermGroup";
import type { TermPickerProps } from "./district.types";

const GROUPS: readonly TermGroupName[] = ["assembly", "lokSabha", "council"];

/** Figma div.tsel.master and its menu (04a): the terms every page opened from this district uses. */
export function TermPicker({ lang, districtName, className }: TermPickerProps) {
  const labelId = useId();
  const valueId = useId();
  const terms = useTermStore((state) => state.terms);
  const setTerm = useTermStore((state) => state.setTerm);
  const label = t(lang, "terms.label", { name: districtName });

  return (
    <Popover>
      <PopoverAnchor asChild>
        <div className={cn("flex items-center gap-3 desk:gap-2", className)}>
          <span id={labelId} className="w-16.75 shrink-0 text-chip text-muted-foreground desk:w-auto desk:whitespace-nowrap">
            {label}
          </span>
          <PopoverTrigger asChild>
            <Button variant="outline" size="pill" aria-labelledby={`${labelId} ${valueId}`} className="flex-1 desk:flex-none">
              <span id={valueId}>
                {t(lang, "terms.summary", {
                  assembly: t(lang, `term.${terms.assembly}.short`),
                  lokSabha: t(lang, `term.${terms.lokSabha}.short`),
                  council: t(lang, `term.${terms.council}.short`),
                })}
              </span>
              <CaretIcon className="h-1.25 w-2" />
            </Button>
          </PopoverTrigger>
        </div>
      </PopoverAnchor>
      <PopoverContent className="w-130 pt-4 pb-3.5">
        <PopoverHeader>
          <PopoverTitle>{label}</PopoverTitle>
          <PopoverDescription>{t(lang, "terms.note")}</PopoverDescription>
        </PopoverHeader>
        {GROUPS.map((group) => (
          <TermGroup
            key={group}
            lang={lang}
            group={group}
            value={terms[group]}
            onValueChange={(id) => setTerm(group, id)}
          />
        ))}
      </PopoverContent>
    </Popover>
  );
}
