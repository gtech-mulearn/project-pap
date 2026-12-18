import type { SearchRecord } from "@/data/search";
import type { Lang } from "@/lib/i18n";

export type SearchResultsViewProps = {
  lang: Lang;
  /** The query as typed (trimmed). */
  query: string;
  /** Results from GET /search, in the API's order (adapters/search loadSearch). */
  results: SearchRecord[];
  /** The query is shorter than the API accepts: no results were asked for. */
  tooShort: boolean;
};
