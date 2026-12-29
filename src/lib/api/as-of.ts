import { cache } from "react";

/** One per page render (React's request cache): the date of the oldest API answer the page was built from. */
const page = cache((): { asOf?: string } => ({}));

/** Called by the API client with the `as_of` of every answer it returns. */
export function noteAsOf(asOf: string | undefined): void {
  const seen = page();
  if (asOf && (!seen.asOf || asOf < seen.asOf)) seen.asOf = asOf;
}

/** The as-of date of the page being rendered; undefined when no answer was read. Call it after the page has its data. */
export function pageAsOf(): string | undefined {
  return page().asOf;
}
