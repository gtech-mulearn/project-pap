"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";

/** The last records opened in this browser (admin notes, guideline 2). Cleared on sign-out (AdminShell). */
const KEY = "pap-console-recent";
const MAX = 10;

export type Recent = { id: string; label: string };

export function readRecent(raw: string | null): Recent[] {
  try {
    const list = JSON.parse(raw ?? "[]");
    return Array.isArray(list) ? list.filter((r) => typeof r?.id === "string" && typeof r?.label === "string") : [];
  } catch {
    return [];
  }
}

/** The newest first, each record once, at most 10. */
export const addRecent = (list: Recent[], r: Recent) => [r, ...list.filter((x) => x.id !== r.id)].slice(0, MAX);

export function rememberRecent(r: Recent) {
  localStorage.setItem(KEY, JSON.stringify(addRecent(readRecent(localStorage.getItem(KEY)), r)));
  window.dispatchEvent(new Event(KEY));
}

export function forgetRecent() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(KEY));
}

const subscribe = (onChange: () => void) => {
  window.addEventListener(KEY, onChange);
  window.addEventListener("storage", onChange); // another tab
  return () => {
    window.removeEventListener(KEY, onChange);
    window.removeEventListener("storage", onChange);
  };
};

/** "Recent" in the top bar: a small list of the records opened last. */
export function RecentRecords() {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY), () => null);
  const list = useMemo(() => readRecent(raw), [raw]);
  if (!list.length) return null;
  return (
    <details className="relative text-note">
      <summary className="cursor-pointer rounded-md border-2 border-border px-3 py-1.5">Recently opened</summary>
      <ul className="absolute right-0 z-20 mt-1 flex w-72 flex-col rounded-md border-2 border-border bg-card p-1 shadow-md">
        {list.map((r) => (
          <li key={r.id}>
            <Link
              href={`/admin/record?id=${encodeURIComponent(r.id)}`}
              className="block truncate rounded px-2 py-1.5 hover:bg-accent"
              onClick={(e) => e.currentTarget.closest("details")?.removeAttribute("open")}
            >
              {r.label}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
