import type { z } from "zod";
import type { useMyLocation, useSearchSuggestions } from "@/hooks";
import type { Lang } from "@/lib/i18n";
import type { searchSchema } from "./search.schema";

export type SearchValues = z.infer<typeof searchSchema>;

export type SearchBoxProps = {
  lang: Lang;
  /** Placeholder examples, typed out one after another. */
  examples: readonly string[];
  /** Show suggestions under the box as the reader types (Home, States 01a). */
  suggest?: boolean;
  /** 03 Search results: the searched query, shown in the box (no location mark, no typed examples). */
  initialQuery?: string;
  className?: string;
};

export type SearchSuggestionsProps = {
  lang: Lang;
  /** What is typed in the box. */
  query: string;
  found: ReturnType<typeof useSearchSuggestions>;
  /** id of the list, for the box's aria-controls; its options are `${id}-0`, `${id}-1`, … */
  id: string;
  /** The option the arrow keys are on; -1 = none. */
  active: number;
};

export type LocationMarkProps = {
  lang: Lang;
  /** Already looking for the location. */
  busy: boolean;
  /** Gets the version of the shapes to look in. */
  onLocate: (mapVersion: string) => void;
};

export type LocationResultProps = {
  lang: Lang;
  location: Pick<ReturnType<typeof useMyLocation>, "isPending" | "error" | "data">;
};
