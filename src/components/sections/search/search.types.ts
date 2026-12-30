import type { SearchCounts, SearchRecord } from "@/data/search";
import type { Lang, Localized } from "@/lib/i18n";

export type SearchResultsViewProps = {
  lang: Lang;
  /** The query as typed (trimmed). */
  query: string;
  /** Results from GET /search, in the API's order (adapters/search loadSearch). */
  results: SearchRecord[];
  /** Every match of each kind (the API's own count): more than the rows when the list is cut. */
  counts: SearchCounts;
  /** The query is shorter than the API accepts: no results were asked for. */
  tooShort: boolean;
  /** The API's own words for a PIN code with no ward. */
  message?: Localized;
};
