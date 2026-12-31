"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useId, useState, type KeyboardEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { ArrowIcon } from "@/components/icons";
import { Button, Form, FormControl, FormField, FormItem, FormLabel, Input } from "@/components/ui";
import { useMyLocation, useReducedMotion, useSearchSuggestions, useTypingText } from "@/hooks";
import { localePath, t } from "@/lib/i18n";
import type { MapStep } from "@/lib/map-steps";
import { searchHref } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { LocationMark } from "./LocationMark";
import { LocationResult } from "./LocationResult";
import { searchSchema } from "./search.schema";
import { SearchSuggestions } from "./SearchSuggestions";
import type { SearchBoxProps, SearchValues } from "./search.types";

/**
 * Figma V6/Search box (564:8318) with the location mark (form.search.big on the home frame). With `initialQuery`
 * it is 03's form#sq2: the query already in the box, no location mark.
 */
export function SearchBox({ lang, examples, suggest = false, initialQuery, className }: SearchBoxProps) {
  const listId = useId();
  const router = useRouter();
  const animate = !useReducedMotion() && initialQuery === undefined;
  const typed = useTypingText(examples, animate);
  const form = useForm<SearchValues>({
    resolver: zodResolver(searchSchema),
    defaultValues: { q: initialQuery ?? "" },
  });
  const query = useWatch({ control: form.control, name: "q" });

  const location = useMyLocation();
  /** What the box is filled with: "Ward 67 · Thoppumpady, Kochi Corporation". Empty outside the covered area. */
  const placeText = (steps: MapStep[]) => (steps.length > 1 ? steps.slice(-2).reverse().map((step) => step.name[lang]).join(", ") : "");
  const steps = location.data?.steps ?? [];
  // The box still says the found place: once edited, it is an ordinary search again.
  const atPlace = query !== "" && query === placeText(steps);

  // The suggestions, as a combobox's list (WAI-ARIA): the arrow keys pick one, Enter opens it, Escape closes the list.
  const suggested = useSearchSuggestions(suggest && !atPlace ? query : "", lang);
  /** What was in the box when Escape closed its list; typing on opens it again. */
  const [closedAt, setClosedAt] = useState<string | null>(null);
  const open = suggested.status !== "idle" && closedAt !== query;
  const listed = open && suggested.status === "ready";
  /** By address, as a newer answer can replace the list under the reader. */
  const [activeHref, setActiveHref] = useState<string | null>(null);
  const active = listed ? suggested.suggestions.findIndex((s) => s.href === activeHref) : -1;

  function onKeyDown(event: KeyboardEvent) {
    const { suggestions } = suggested;
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && suggestions.length > 0) {
      event.preventDefault();
      // Past either end it starts again from the other; at(-1) is the last.
      const next = event.key === "ArrowDown" ? (active + 1) % suggestions.length : Math.max(active, 0) - 1;
      setClosedAt(null);
      setActiveHref(suggestions.at(next)!.href);
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      router.push(suggestions[active].href);
    } else if (event.key === "Escape" && open) {
      event.preventDefault(); // the browser would empty a search box
      setClosedAt(query);
      setActiveHref(null);
    }
  }

  function onLocate(mapVersion: string) {
    form.setValue("q", "");
    location.mutate(mapVersion, {
      onSuccess: (found) => {
        const text = placeText(found.steps);
        if (!text || form.getValues("q")) return; // not over what was typed meanwhile
        form.setValue("q", text);
        form.setFocus("q"); // Enter then opens the place, and does not press the pin again
      },
    });
  }

  function onSubmit({ q }: SearchValues) {
    // Straight to its page: ward names and numbers repeat between local bodies, so a search could miss it.
    router.push(localePath(lang, (atPlace && steps.at(-1)?.path) || searchHref(q)));
  }

  return (
    <Form {...form}>
      <div className={cn("w-full max-w-150", className)}>
        <form
          role="search"
          onSubmit={form.handleSubmit(onSubmit)}
          className={cn(
            "flex h-15 w-full items-center gap-2 rounded-full border-2 border-border bg-card pr-1 shadow-hard-l focus-within:focus-ring",
            initialQuery === undefined ? "pl-2" : "pl-3.5",
          )}
        >
          {initialQuery === undefined && <LocationMark lang={lang} busy={location.isPending} onLocate={onLocate} />}
          <FormField
            control={form.control}
            name="q"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel className="sr-only">{t(lang, "search.label")}</FormLabel>
                <FormControl>
                  <Input
                    variant="bare"
                    type="search"
                    autoComplete="off"
                    placeholder={animate ? `${typed}|` : typed}
                    {...(suggest && {
                      role: "combobox",
                      "aria-autocomplete": "list" as const,
                      "aria-expanded": listed,
                      "aria-controls": listed ? listId : undefined,
                      "aria-activedescendant": active >= 0 ? `${listId}-${active}` : undefined,
                      onKeyDown,
                    })}
                    {...field}
                    onChange={(event) => {
                      setClosedAt(null);
                      setActiveHref(null);
                      field.onChange(event);
                    }}
                  />
                </FormControl>
              </FormItem>
            )}
          />
          <Button type="submit" size="icon" aria-label={t(lang, "search.submit")}>
            <ArrowIcon className="size-6" />
          </Button>
        </form>
        {/* Typing puts the suggestions in its place. */}
        {(!query.trim() || atPlace) && !location.isIdle && (
          <div className="mt-4.5 max-w-135">
            <LocationResult lang={lang} location={location} />
          </div>
        )}
        {suggest && (
          <p role="status" className="sr-only">
            {listed && t(lang, "search.suggestionCount", { count: suggested.suggestions.length })}
          </p>
        )}
        {open && <SearchSuggestions lang={lang} query={query} found={suggested} id={listId} active={active} />}
      </div>
    </Form>
  );
}
