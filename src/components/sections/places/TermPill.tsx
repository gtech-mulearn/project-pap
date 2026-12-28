"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { CaretIcon } from "@/components/icons";
import { Button, Popover, PopoverContent, PopoverTrigger } from "@/components/ui";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { TermPillProps } from "./places.types";

const OPTION = "flex min-h-11 items-center rounded-full px-3 text-button";

/**
 * Figma div.tsel: "Term" and the term this page shows. With `options`, the pill opens the term menu (States 05t, 06t,
 * 07t: Figma div.tmenu); each term is a link, so the chosen term is in the address (05p). A term the API does not
 * have yet is listed but cannot be opened. Without `options` (the ward page) it only names the term.
 */
export function TermPill({ lang, term, options, className }: TermPillProps) {
  const labelId = useId();
  const valueId = useId();
  const [open, setOpen] = useState(false);
  const label = (
    <span id={labelId} className="text-chip text-muted-foreground">
      {t(lang, "placePage.term")}
    </span>
  );

  if (!options) {
    return (
      <p className={cn("flex items-center gap-3 desk:gap-2", className)}>
        {label}
        <span className="inline-flex min-h-12 items-center rounded-full border-2 border-border bg-card px-4 text-button shadow-hard-xs">
          {term}
        </span>
      </p>
    );
  }

  return (
    <div className={cn("flex items-center gap-3 desk:gap-2", className)}>
      {label}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="pill" aria-labelledby={`${labelId} ${valueId}`} className="min-h-12 min-w-0 shrink">
            <span id={valueId}>{term}</span>
            <CaretIcon className="h-1.25 w-2" />
          </Button>
        </PopoverTrigger>
        <PopoverContent sideOffset={5} className="w-66.25 p-2">
          <ul className="flex flex-col">
            {options.map((option) => (
              <li key={option.id}>
                {option.href ? (
                  <Link
                    href={option.href}
                    aria-current={option.selected ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(OPTION, option.selected ? "bg-foreground text-background" : "hover:bg-accent")}
                  >
                    {option.label}
                  </Link>
                ) : (
                  <span aria-disabled="true" className={cn(OPTION, "text-muted-foreground")}>
                    {option.label}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
    </div>
  );
}
