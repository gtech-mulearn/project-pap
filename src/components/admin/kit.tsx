"use client";

import { SearchIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Crumbs, inputClass, type Crumb } from "./parts";
import { Skeleton } from "./Skeleton";

/** The layout parts every console page is made of. */

/** The top of a page: its trail, its name, one line about it, and its actions on the right (`children`). */
export function PageHeader({ crumbs, title, description, children }: { crumbs?: Crumb[]; title: ReactNode; description?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        {crumbs && <Crumbs items={crumbs} />}
        <h1 className="flex flex-wrap items-center gap-2 text-page-title break-words">{title}</h1>
        {description && <div className="max-w-3xl text-note text-muted-foreground">{description}</div>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** A white box with a title and, on the right, a small control. */
export function Panel({ title, count, aside, note, className, children }: { title: ReactNode; count?: number; aside?: ReactNode; note?: string; className?: string; children: ReactNode }) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-3 rounded-md border border-border bg-card p-4 text-note", className)}>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 className="flex items-center gap-2 text-panel-title">
            {title}
            {count !== undefined && <span className="text-note font-normal text-muted-foreground tabular-nums">{count.toLocaleString("en-IN")}</span>}
          </h2>
          {aside}
        </div>
        {note && <p className="text-row-meta text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  );
}

/** The look of one tab: ConsoleTabs and FilterTabs share it. */
export const tabClass = (current: boolean) =>
  cn(
    "-mb-px inline-flex h-control shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-3 text-note whitespace-nowrap transition-colors focus-visible:-outline-offset-2",
    current ? "border-foreground font-bold" : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
  );

export const tabCountClass = "text-row-meta font-normal text-muted-foreground tabular-nums";

/** The line tabs stand on: one line that scrolls sideways on a phone, or several lines with `wrap`. */
export const tabRowClass = (wrap?: boolean) => cn("flex shadow-[inset_0_-1px_0_var(--border)]", wrap ? "flex-wrap" : "overflow-x-auto overflow-y-hidden pb-px [scrollbar-width:none]");

export type FilterTab = { key: string; label: string; count?: number | null; /** Its count is on the way. */ counting?: boolean; current: boolean; href?: string; onSelect?: () => void };

/** The views of a list, each with its count: links when the view is in the address (`href`), else buttons. `children` follow the last one. */
export function FilterTabs({ label, tabs, wrap, children }: { label: string; tabs: FilterTab[]; wrap?: boolean; children?: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const chosen = tabs.find((t) => t.current)?.key;
  // On a phone the chosen view may be past the edge.
  useEffect(() => {
    list.current?.querySelector("[aria-current=page], [aria-pressed=true]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [chosen]);
  return (
    <nav aria-label={label} className="min-w-0">
      <ul ref={list} className={tabRowClass(wrap)}>
        {tabs.map((t) => {
          const words = (
            <>
              {t.label}
              {t.count != null ? <span className={tabCountClass}>{t.count.toLocaleString("en-IN")}</span> : t.counting && <Skeleton className="h-2.5 w-5" />}
            </>
          );
          return (
            <li key={t.key} className="flex shrink-0">
              {t.href ? (
                <Link href={t.href} scroll={false} onClick={t.onSelect} aria-current={t.current ? "page" : undefined} className={tabClass(t.current)}>
                  {words}
                </Link>
              ) : (
                <button type="button" aria-pressed={t.current} onClick={t.onSelect} className={tabClass(t.current)}>
                  {words}
                </button>
              )}
            </li>
          );
        })}
        {children && <li className="flex shrink-0 items-center">{children}</li>}
      </ul>
    </nav>
  );
}

/**
 * The search box above a list. It searches as you type (D35), `delay` ms after the last key; Enter searches at once.
 * `value` is the search now in use, often from the address: the box follows it when it changes by another way (Back,
 * "Clear all"), but never while its own searches come in.
 */
export function SearchBox({ label, placeholder, value, onSearch, delay = 350, className }: { label: string; placeholder: string; value: string; onSearch: (text: string) => void; delay?: number; className?: string }) {
  const [typed, setTyped] = useState(value);
  /** Searches sent whose `value` has not come back yet: one that does is ours, anything else came from elsewhere. */
  const [pending, setPending] = useState<string[]>([]);
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    const at = pending.lastIndexOf(value);
    setSeen(value);
    setPending(at < 0 ? [] : pending.slice(at + 1));
    if (at < 0) setTyped(value);
  }
  const text = typed.trim();
  const sent = pending[pending.length - 1] ?? value;
  // The list may be filtered another way meanwhile: always search with the latest handler.
  const latest = useRef(onSearch);
  useEffect(() => {
    latest.current = onSearch;
  });
  const search = () => {
    if (text === sent) return;
    setPending((p) => [...p, text]);
    latest.current(text);
  };
  useEffect(() => {
    if (text === sent) return;
    const timer = setTimeout(() => {
      setPending((p) => [...p, text]);
      latest.current(text);
    }, delay);
    return () => clearTimeout(timer);
  }, [text, sent, delay]);
  return (
    <form role="search" className={cn("relative w-full sm:w-72", className)} onSubmit={(e) => (e.preventDefault(), search())}>
      <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        className={cn(inputClass, "pl-9")}
        value={typed}
        autoComplete="off"
        onChange={(e) => setTyped(e.target.value)}
      />
    </form>
  );
}

/** A person's or account's initials. */
export function Avatar({ name, muted, large }: { name: string; muted?: boolean; large?: boolean }) {
  return (
    <span aria-hidden className={cn("inline-flex shrink-0 items-center justify-center rounded-sm font-bold", large ? "size-11 text-panel-title" : "size-7 text-caption", muted ? "border border-border text-muted-foreground" : "bg-secondary")}>
      {initials(name)}
    </span>
  );
}

/** "Admin 2" → "A2", "Nia Thomas" → "NT". */
export const initials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((w) => [...w][0]).join("").toUpperCase() || "?";
};
