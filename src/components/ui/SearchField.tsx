"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { routes, searchHref } from "@/lib/routes";

type SearchFieldProps = {
  placeholder: string;
  label: string;
  className?: string;
};

/**
 * Figma component "Search field" (46:70): 56 px pill with search icon.
 * The placeholder is drawn as an overlay so long Malayalam text can wrap onto
 * two lines exactly as in the Figma frames (native placeholders cannot wrap).
 * Submitting opens 02 Search results; an empty submit does nothing. Without JavaScript the form
 * still GETs /search?q=…, and a blank query there redirects to Home.
 */
export function SearchField({ placeholder, label, className = "" }: SearchFieldProps) {
  const router = useRouter();
  const id = useId();
  const [query, setQuery] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = query.trim();
    // Empty or blank: nothing to search for, so stay on the page (Figma has no empty-search screen).
    if (!q) return;
    router.push(searchHref(q));
  }

  return (
    <form
      role="search"
      action={routes.search}
      onSubmit={onSubmit}
      className={`flex h-14 items-center gap-3 rounded-pill border border-line bg-surface px-5 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-label ${className}`}
    >
      <Image src="/assets/icons/search.svg" alt="" width={24} height={24} unoptimized className="shrink-0" />
      <div className="relative min-w-px flex-1">
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        {query === "" && (
          <span aria-hidden className="t-body pointer-events-none absolute inset-x-0 top-1/2 line-clamp-2 -translate-y-1/2 text-muted-foreground">
            {placeholder}
          </span>
        )}
        <input
          id={id}
          name="q"
          type="search"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="t-body relative block h-6 w-full bg-transparent text-ink outline-none [&::-webkit-search-cancel-button]:hidden"
        />
      </div>
    </form>
  );
}
