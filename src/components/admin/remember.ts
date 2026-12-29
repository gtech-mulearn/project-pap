import type { SourceState } from "./SourceBox";

/** What this browser tab remembers between console pages; all of it is forgotten at sign-out. */

const LISTS = "pap-console-lists";
const SOURCE = "pap-console-last-source";

const read = (key: string): unknown => {
  try {
    return JSON.parse(globalThis.sessionStorage?.getItem(key) ?? "null");
  } catch {
    return null;
  }
};

/** A list's filters, sort and page as last seen: `list` is its plain address (kindHref), `address` the one on screen. */
export function rememberList(list: string, address: string) {
  sessionStorage.setItem(LISTS, JSON.stringify({ ...(read(LISTS) as object | null), [list]: address }));
}

/** The way back to a list as it was left (a page's trail, Cancel); the side menu always opens it afresh. */
export function lastList(list: string): string {
  const address = (read(LISTS) as Record<string, unknown> | null)?.[list];
  // Only ever the same list, whatever is stored.
  return typeof address === "string" && (address === list || address.startsWith(`${list}${list.includes("?") ? "&" : "?"}`)) ? address : list;
}

/** The source of the last saved form, offered on the next one. Its page is left out: that is each value's own. */
export function rememberSource(source: SourceState) {
  if (source.mode !== "keep") sessionStorage.setItem(SOURCE, JSON.stringify({ ...source, page: "" }));
}

export function lastSource(): SourceState | null {
  const s = read(SOURCE);
  return s && typeof s === "object" && "mode" in s && "id" in s && "title" in s ? (s as SourceState) : null;
}

export function forgetRemembered() {
  sessionStorage.removeItem(LISTS);
  sessionStorage.removeItem(SOURCE);
}
