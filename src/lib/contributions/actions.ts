"use server";

import { loadContributions, readAction } from ".";

/** "Show more": the next page of the list. The API sends no CORS headers, so the browser asks for it here. */
export async function fetchMoreContributions(action: string, after: string) {
  if (typeof after !== "string" || !/^[\w:.-]{1,100}$/.test(after)) throw new Error("Not a place in the list.");
  const { rows, next } = await loadContributions(readAction(action), after);
  return { rows, next };
}
