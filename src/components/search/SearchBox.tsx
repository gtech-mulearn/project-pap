"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { ArrowIcon } from "@/components/icons";
import { Button, Form, FormControl, FormField, FormItem, FormLabel, Input } from "@/components/ui";
import { useReducedMotion, useTypingText } from "@/hooks";
import { localePath, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { LocationMark } from "./LocationMark";
import { searchSchema } from "./search.schema";
import type { SearchBoxProps, SearchValues } from "./search.types";

/** Figma V6/Search box (564:8318) with the location mark (form.search.big on the home frame). */
export function SearchBox({ lang, examples, className }: SearchBoxProps) {
  const router = useRouter();
  const animate = !useReducedMotion();
  const typed = useTypingText(examples, animate);
  const form = useForm<SearchValues>({
    resolver: zodResolver(searchSchema),
    defaultValues: { q: "" },
  });

  function onSubmit({ q }: SearchValues) {
    router.push(localePath(lang, `/search?q=${encodeURIComponent(q)}`));
  }

  return (
    <Form {...form}>
      <form
        role="search"
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn(
          "flex h-15 w-full max-w-150 items-center gap-2 rounded-full border-2 border-border bg-card pr-1 pl-2 shadow-hard-l focus-within:focus-ring",
          className,
        )}
      >
        <LocationMark />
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
    </Form>
  );
}
