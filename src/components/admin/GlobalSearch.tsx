"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { staff } from "@/lib/staff/client";
import { inputClass } from "./parts";

type Result = {
  id: string;
  kind: string;
  kind_label: string;
  label: string;
  withdrawn: boolean;
  matched: { field: string; label: string; text: string } | null;
};
type Answer = { q: string; total: number; results: Result[] };

const recordHref = (id: string) => `/admin/record?id=${encodeURIComponent(id)}`;

/**
 * The top bar's search (GET /staff/v1/search, A35): every kind, published or not, in English or Malayalam, near
 * spellings, or a pasted ID. A combobox: arrow keys move through the results, Enter opens one, Escape closes the list.
 * "/" anywhere on the page, outside a field, moves to the box.
 */
export function GlobalSearch() {
  const router = useRouter();
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 250);
    return () => clearTimeout(t);
  }, [text]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      // Not while typing, and not behind an open dialog or menu.
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable], [role=dialog], [role=menu]")) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const search = useQuery({
    queryKey: ["staff", "global-search", q],
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
    queryFn: () => staff<Answer>(`search?${new URLSearchParams({ q, limit: "20" })}`),
  });
  const results = q.length >= 2 ? (search.data?.results ?? []) : [];
  const shown = open && q.length >= 2;

  const go = (r: Result) => {
    setOpen(false);
    setText("");
    router.push(recordHref(r.id));
  };

  return (
    <div className="group relative w-full max-w-xl">
      <label htmlFor={`${listId}-input`} className="sr-only">
        Search every record
      </label>
      <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={input}
        id={`${listId}-input`}
        type="search"
        role="combobox"
        aria-expanded={shown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
        aria-keyshortcuts="/"
        className={cn(inputClass, "h-11 rounded-full bg-background pr-11 pl-11")}
        placeholder="Search records by name or ID"
        autoComplete="off"
        value={text}
        onChange={(e) => (setText(e.target.value), setOpen(true), setActive(-1))}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") return setOpen(false);
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
            if (results.length) setActive((i) => (e.key === "ArrowDown" ? (i + 1) % results.length : (i <= 0 ? results.length : i) - 1));
          }
          if (e.key === "Enter" && shown && results[active]) {
            e.preventDefault();
            go(results[active]);
          }
        }}
      />
      {!text && (
        <kbd aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 hidden size-6 -translate-y-1/2 items-center justify-center rounded-bar border border-line bg-card font-sans text-row-meta text-muted-foreground group-focus-within:hidden md:flex">
          /
        </kbd>
      )}
      {shown && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-96 overflow-y-auto rounded-md border-2 border-border bg-card shadow-md">
          <ul id={listId} role="listbox" aria-label="Search results">
            {results.map((r, i) => (
              <li
                key={r.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                // Keep focus in the box so the click is not lost to its blur.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(r)}
                className={cn("cursor-pointer px-3 py-2 text-note hover:bg-accent", i === active && "bg-secondary")}
              >
                <span className="block font-bold">
                  {r.label || r.id}
                  {r.withdrawn && <span className="ml-2 font-normal text-destructive">(withdrawn)</span>}
                </span>
                <span className="block text-row-meta text-muted-foreground">
                  {r.kind_label}
                  {r.matched && ` · ${r.matched.label}: ${r.matched.text}`}
                </span>
              </li>
            ))}
          </ul>
          <p role="status" className="px-3 py-2 text-row-meta text-muted-foreground">
            {search.error
              ? "The search failed. Try again."
              : search.isPending || search.isFetching
                ? "Searching…"
                : search.data && search.data.total > results.length
                  ? `Showing ${results.length} of ${search.data.total}. Type more to narrow it.`
                  : results.length === 0
                    ? "Nothing found."
                    : `${results.length} found.`}
          </p>
        </div>
      )}
    </div>
  );
}
