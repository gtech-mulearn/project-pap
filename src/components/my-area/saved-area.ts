import { useMemo, useSyncExternalStore } from "react";
import type { Localized } from "@/lib/i18n";

/** The ward or place the reader saved as "My area" (#112). It stays in this browser and is never sent anywhere. */
export type SavedArea = {
  /** The page's address without the language: "/ward/…" or "/place/…". */
  path: string;
  name: Localized;
};

const KEY = "pap.my-area";

/** What is stored, or null when there is nothing or it is not an area page of this site (it becomes a link). */
export function parseArea(raw: string | null): SavedArea | null {
  try {
    const { path, name } = JSON.parse(raw ?? "null");
    const ok = /^\/(ward|place)\/[\w%.~-]+$/.test(path) && [name.en, name.ml].every((n) => typeof n === "string" && n !== "");
    return ok ? { path, name: { en: name.en, ml: name.ml } } : null;
  } catch {
    return null;
  }
}

/** Saves the area in place of any earlier one; null removes it. False when the browser does not allow storage. */
export function storeArea(area: SavedArea | null): boolean {
  try {
    if (area) localStorage.setItem(KEY, JSON.stringify(area));
    else localStorage.removeItem(KEY);
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(KEY));
  return true;
}

function read() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(KEY, onChange);
  window.addEventListener("storage", onChange); // another tab
  return () => {
    window.removeEventListener(KEY, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The saved area; null on the server and in the first render, so the page matches the server's HTML. */
export function useSavedArea(): SavedArea | null {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => parseArea(raw), [raw]);
}
