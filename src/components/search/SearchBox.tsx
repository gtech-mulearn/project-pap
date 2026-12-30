"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useId } from "react";
import { useForm, useWatch } from "react-hook-form";
import { ArrowIcon } from "@/components/icons";
import { Button, Form, FormControl, FormField, FormItem, FormLabel, Input } from "@/components/ui";
import { useReducedMotion, useTypingText } from "@/hooks";
import { localePath, t } from "@/lib/i18n";
import { searchHref } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { LocationMark } from "./LocationMark";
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

  function onSubmit({ q }: SearchValues) {
    router.push(localePath(lang, searchHref(q)));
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
          {initialQuery === undefined && <LocationMark />}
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
                    // The list is only rendered once something is typed (SearchSuggestions is null while idle).
                    aria-controls={suggest && query.trim() ? listId : undefined}
                    {...field}
                  />
                </FormControl>
              </FormItem>
            )}
          />
          <Button type="submit" size="icon" aria-label={t(lang, "search.submit")}>
            <ArrowIcon className="size-6" />
          </Button>
        </form>
        {suggest && <SearchSuggestions lang={lang} query={query} id={listId} />}
      </div>
    </Form>
  );
}
