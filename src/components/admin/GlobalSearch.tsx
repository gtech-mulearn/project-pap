"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { consoleRoutes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { canAdmin, canVerify, staff, type KindSpec, type Me } from "@/lib/staff/client";
import { inMenu, kindHref, splitLabel } from "./catalogue";
import { leaving } from "./LeaveGuard";
import { inputClass, useKinds } from "./parts";

type Result = {
  id: string;
  kind: string;
  kind_label: string;
  label: string;
  withdrawn: boolean;
  matched: { field: string; label: string; text: string } | null;
};
type Answer = { q: string; total: number; results: Result[] };

/** The console's own pages, by the words staff may type for them. */
const PAGES: { href: string; label: string; may?: (me: Me) => boolean }[] = [
  { href: "/admin/queue", label: "To verify", may: canVerify },
  { href: "/admin/reports", label: "Reader feedback" },
  { href: "/admin/coverage", label: "Coverage register" },
  { href: "/admin/merges", label: "Merge people" },
  { href: consoleRoutes.mapShapes, label: "Map shapes" },
  { href: consoleRoutes.mapSettings, label: "Map settings" },
  { href: consoleRoutes.liveImport, label: "Live data import", may: canAdmin },
  { href: "/admin/accounts", label: "Staff accounts", may: canAdmin },
  { href: "/admin/help", label: "Help" },
];
const PAGES_SHOWN = 3;

/** Pages and kinds with a word that starts like the search: "wor" → Works. */
function pagesFor(q: string, me: Me, kinds: KindSpec[]): { href: string; label: string }[] {
  const words = q.toLowerCase();
  return [...PAGES.filter((p) => !p.may || p.may(me)), ...kinds.filter((k) => inMenu(k.kind)).map((k) => ({ href: kindHref(k.kind), label: splitLabel(k.label).name }))]
    .filter((p) => ` ${p.label.toLowerCase()}`.includes(` ${words}`))
    .slice(0, PAGES_SHOWN)
    .map(({ href, label }) => ({ href, label }));
}

/**
 * The top bar's search (GET /staff/v1/search, A35): every kind, published or not, in English or Malayalam, near
 * spellings, or a pasted ID. A combobox: arrow keys move through the results, Enter opens one, Escape closes the list.
 * "/" anywhere on the page, outside a field, moves to the box.
 */
export function GlobalSearch({ me }: { me: Me }) {
  const router = useRouter();
  const kinds = useKinds();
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
  // Pages first, then records. The first one is marked: Enter opens it, unless the results are still for earlier words.
  const pages = shown ? pagesFor(q, me, kinds.data ?? []) : [];
  const choices = [
    ...pages.map((p) => ({ key: p.href, href: p.href, label: p.label, sub: "Open the page", withdrawn: false })),
    ...results.map((r) => ({ key: r.id, href: consoleRoutes.record(r.id), label: r.label || r.id, sub: `${r.kind_label}${r.matched ? ` · ${r.matched.label}: ${r.matched.text}` : ""}`, withdrawn: r.withdrawn })),
  ];
  const fresh = q === text.trim() && !search.isPlaceholderData && !search.isPending;
  const at = Math.min(Math.max(active, 0), choices.length - 1);

  const go = (href: string) => {
    setOpen(false);
    leaving(() => {
      setText("");
      router.push(href);
    });
  };

  return (
    <div className="group relative w-full max-w-xl">
      <label htmlFor={`${listId}-input`} className="sr-only">
        Search every record
      </label>
      <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={input}
        id={`${listId}-input`}
        type="search"
        role="combobox"
        aria-expanded={shown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={shown && at >= 0 ? `${listId}-${at}` : undefined}
        aria-keyshortcuts="/"
        className={cn(inputClass, "border-border bg-background pr-10 pl-9")}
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
            if (choices.length) setActive(e.key === "ArrowDown" ? (at + 1) % choices.length : (at <= 0 ? choices.length : at) - 1);
          }
          if (e.key === "Enter") {
            e.preventDefault();
            if (shown && choices[at] && (fresh || active >= 0)) go(choices[at].href);
            else setQ(text.trim());
          }
        }}
      />
      {!text && (
        <kbd aria-hidden className="pointer-events-none absolute top-1/2 right-2 hidden size-4 -translate-y-1/2 items-center justify-center rounded-bar border border-line bg-card font-sans text-row-meta text-muted-foreground group-focus-within:hidden md:flex">
          /
        </kbd>
      )}
      {shown && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-96 overflow-y-auto rounded-md border border-border bg-card shadow-lg">
          <ul id={listId} role="listbox" aria-label="Search results">
            {choices.map((r, i) => (
              <li
                key={r.key}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === at}
                // Keep focus in the box so the click is not lost to its blur.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(r.href)}
                className={cn("cursor-pointer px-3 py-2 text-note hover:bg-accent", i === at && "bg-secondary")}
              >
                <span className="block font-bold">
                  {r.label}
                  {r.withdrawn && <span className="ml-2 font-normal text-destructive">(withdrawn)</span>}
                </span>
                <span className="block text-row-meta text-muted-foreground">
                  {r.sub}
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
                    ? "No record found."
                    : `${results.length} ${results.length === 1 ? "record" : "records"} found. Enter opens the marked one.`}
          </p>
        </div>
      )}
    </div>
  );
}
