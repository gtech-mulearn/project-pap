import type { z } from "zod";
import type { Lang } from "@/lib/i18n";
import type { searchSchema } from "./search.schema";

export type SearchValues = z.infer<typeof searchSchema>;

export type SearchBoxProps = {
  lang: Lang;
  /** Placeholder examples, typed out one after another. */
  examples: readonly string[];
  className?: string;
};

export type LocationMarkProps = {
  className?: string;
};
