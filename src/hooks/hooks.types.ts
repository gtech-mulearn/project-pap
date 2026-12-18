export type TypingOptions = {
  /** Milliseconds per typed character. */
  typeMs?: number;
  /** Milliseconds per deleted character. */
  deleteMs?: number;
  /** Milliseconds the full text stays before it is deleted. */
  holdMs?: number;
};

/** One row under the Home search box (GET /api/search). */
export type SearchSuggestion = { title: string; caption: string; href: string };

/** What the suggestion list shows: nothing typed, loading, rows, no matches, or the records service failed. */
export type SearchSuggestionsState = {
  status: "idle" | "loading" | "ready" | "empty" | "error";
  suggestions: SearchSuggestion[];
  /** The text the rows answer (marked in their titles). */
  query: string;
};
