"use client";

import { useMemo, useSyncExternalStore } from "react";

/** Rows a table can show at a time; the first is the default. */
export const ROW_CHOICES = [10, 25, 50, 100];

/** How this browser likes the console: the side menu shrunk to icons or not, its groups opened or closed by hand, and rows per table page. */
export type MenuState = { collapsed: boolean; groups: Record<string, boolean>; rows: number };

const KEY = "pap-console-menu";

export function readMenu(raw: string | null): MenuState {
  try {
    const saved = JSON.parse(raw ?? "{}");
    const groups = Object.entries(saved?.groups ?? {}).filter((g): g is [string, boolean] => typeof g[1] === "boolean");
    return { collapsed: saved?.collapsed === true, groups: Object.fromEntries(groups), rows: ROW_CHOICES.includes(saved?.rows) ? saved.rows : ROW_CHOICES[0] };
  } catch {
    return { collapsed: false, groups: {}, rows: ROW_CHOICES[0] };
  }
}

/** A group is as the reader left it; one never touched is open only when it holds the current page. */
export const groupOpen = (state: MenuState, id: string, holdsCurrent: boolean) => state.groups[id] ?? holdsCurrent;

function change(update: (state: MenuState) => MenuState) {
  localStorage.setItem(KEY, JSON.stringify(update(readMenu(localStorage.getItem(KEY)))));
  window.dispatchEvent(new Event(KEY));
}

export const toggleMenu = () => change((s) => ({ ...s, collapsed: !s.collapsed }));
export const setRows = (rows: number) => change((s) => ({ ...s, rows }));
export const setGroup = (id: string, open: boolean) => change((s) => ({ ...s, groups: { ...s.groups, [id]: open } }));

const subscribe = (onChange: () => void) => {
  window.addEventListener(KEY, onChange);
  window.addEventListener("storage", onChange); // another tab
  return () => {
    window.removeEventListener(KEY, onChange);
    window.removeEventListener("storage", onChange);
  };
};

export function useMenuState(): MenuState {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY), () => null);
  return useMemo(() => readMenu(raw), [raw]);
}
