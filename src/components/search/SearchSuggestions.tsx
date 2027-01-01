"use client";

import Link from "next/link";
import { t } from "@/lib/i18n";
import { textLang } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { SearchSuggestionsProps } from "./search.types";

/** The title with the first place it contains the query marked (Figma "Kala"massery). */
export function Marked({ text, query }: { text: string; query: string }) {
  const at = text.toLocaleLowerCase().indexOf(query.toLocaleLowerCase());
  if (!query || at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded-bar bg-trail-yellow-light px-0.5 text-inherit">{text.slice(at, at + query.length)}</mark>
      {text.slice(at + query.length)}
    </>
  );
}

/** A row under the Home search box. */
export const ROW = "rounded-art border border-line bg-card px-3.75 py-3";

/**
 * States 01a · Home · search suggestions (Figma 595:19614, phone 595:20516): up to five people and places for what is
 * typed, from the first letter, each opening its page. While the first answer loads, when nothing matches and when
 * search fails, one status row says so (a failure is never shown as "no matches").
 */
export function SearchSuggestions({ lang, query, found, id, active }: SearchSuggestionsProps) {
  const { status, suggestions, query: matched } = found;
  if (status === "idle") return null;

  if (status !== "ready") {
    const message =
      status === "loading"
        ? t(lang, "search.loading")
        : status === "empty"
          ? t(lang, "search.noResults", { q: query.trim() })
          : t(lang, "search.error");
    return (
      <div className="mt-4.5 max-w-135">
        <p
          role={status === "error" ? "alert" : "status"}
          className={cn(ROW, "text-row-meta", status === "error" ? "text-destructive" : "text-muted-foreground")}
        >
          {message}
        </p>
      </div>
    );
  }

  return (
    <div id={id} role="listbox" aria-label={t(lang, "search.suggestions")} className="mt-4.5 flex max-w-135 flex-col gap-1.5">
      {suggestions.map((s, i) => (
        <Link
          key={s.href}
          ref={i === active ? (row) => row?.scrollIntoView({ block: "nearest" }) : undefined}
          id={`${id}-${i}`}
          role="option"
          aria-selected={i === active}
          // Focus stays in the box: the arrow keys move through the rows.
          tabIndex={-1}
          href={s.href}
          className={cn("flex items-start justify-between gap-4", ROW, "hover:bg-accent focus-visible:focus-ring", i === active && "bg-accent focus-ring")}
        >
          <b lang={textLang(s.title, lang)} className="min-w-0 text-row-title">
            <Marked text={s.title} query={matched} />
          </b>
          <span className="max-w-[55%] text-right text-row-meta text-muted-foreground">{s.caption}</span>
        </Link>
      ))}
    </div>
  );
}
