"use client";

import { HistoryIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { Button } from "./Button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { consoleRoutes } from "@/lib/routes";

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
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" aria-label="Recently opened">
          <HistoryIcon className="size-4" />
          <span className="hidden desk:inline">Recent</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-72 rounded-md shadow-lg">
        <DropdownMenuLabel>Recently opened</DropdownMenuLabel>
        {list.map((r) => (
          <DropdownMenuItem key={r.id} asChild className="min-h-8 cursor-pointer">
            <Link href={consoleRoutes.record(r.id)}>
              <span className="truncate">{r.label}</span>
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
