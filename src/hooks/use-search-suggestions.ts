"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/i18n";
import type { SearchSuggestion, SearchSuggestionsState } from "./hooks.types";

/** Short enough to follow each keystroke, long enough not to ask for every letter of a fast typist. */
const DEBOUNCE_MS = 150;

/**
 * States 01a: the Home search's suggestions for what is typed, from the first character, read from /api/search.
 * `status`: "loading" until the first answer for this text, "empty" when nothing matches, "error" when the records
 * service failed (never shown as "no matches"). While a newer answer loads, the last list stays up.
 */
export function useSearchSuggestions(query: string, lang: Lang): SearchSuggestionsState {
  const typed = query.trim();
  const [settled, setSettled] = useState(typed);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(typed), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [typed]);

  const result = useQuery({
    queryKey: ["search-suggestions", lang, settled],
    queryFn: async ({ signal }): Promise<SearchSuggestion[]> => {
      const response = await fetch(`/api/search?${new URLSearchParams({ q: settled, lang })}`, { signal });
      if (!response.ok) throw new Error(`Search suggestions failed: ${response.status}`);
      return response.json();
    },
    enabled: settled.length > 0,
    placeholderData: keepPreviousData,
    retry: false,
  });

  if (typed.length === 0) return { status: "idle", suggestions: [], query: "" };
  if (result.isError && !result.isFetching) return { status: "error", suggestions: [], query: settled };
  const suggestions = result.data ?? [];
  // Typed but not answered yet (debounce or request): the previous list, else the loading row.
  if (suggestions.length === 0 && (settled !== typed || result.isFetching || result.isPlaceholderData)) {
    return { status: "loading", suggestions: [], query: settled };
  }
  return { status: suggestions.length > 0 ? "ready" : "empty", suggestions, query: settled };
}
