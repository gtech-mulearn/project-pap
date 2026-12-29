"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronDownIcon } from "lucide-react";
import { useDeferredValue, useId, useState } from "react";
import { Button } from "./Button";
import { cn } from "@/lib/utils";
import { inputClass } from "./parts";

export type Option = { value: string; label: string; hint?: string };

/**
 * A searchable drop-down (admin notes D14, N13, N40): staff type to filter and pick a readable label; the value (a
 * code or a record ID) stays in the background. `options` are filtered here; `search` asks the server, also with an
 * empty text, so the first choices show before typing (admin notes A10).
 */
export function SearchSelect({
  id,
  value,
  selectedLabel,
  onChange,
  options,
  search,
  searchKey,
  placeholder,
  invalid,
  describedBy,
}: {
  id: string;
  value: string;
  /** The picked option's label, when the options are not at hand (a record picked earlier). */
  selectedLabel?: string;
  onChange: (value: string, option?: Option) => void;
  options?: Option[];
  search?: (q: string) => Promise<Option[]>;
  /** What `search` searches, for its cache. */
  searchKey?: unknown;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const listId = useId();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const q = useDeferredValue(text.trim());

  const remote = useQuery({
    queryKey: ["staff", "pick", searchKey, q],
    enabled: !!search && open,
    staleTime: 60_000,
    queryFn: () => search!(q),
  });
  const words = q.toLowerCase();
  const shown: Option[] = options
    ? options.filter((o) => !words || o.label.toLowerCase().includes(words) || o.value.toLowerCase().includes(words))
    : (remote.data ?? []);

  const picked = options?.find((o) => o.value === value);
  const pickedLabel = picked?.label ?? selectedLabel;

  const choose = (o: Option) => {
    onChange(o.value, o);
    setText("");
    setOpen(false);
  };

  if (value && !open) {
    return (
      <div className="flex min-h-control items-center justify-between gap-2 rounded-sm border border-input bg-card pr-1 pl-3">
        <span className="text-body">{pickedLabel ?? "Loading…"}</span>
        <Button size="sm" type="button" variant="ghost" onClick={() => setOpen(true)} aria-label={`Change ${pickedLabel ?? "the choice"}`}>
          Change
        </Button>
      </div>
    );
  }

  let status: string | null = null;
  if (search && remote.isFetching) status = q ? "Searching…" : "Loading choices…";
  else if (search && remote.error) status = "The search failed. Try again.";
  else if (shown.length === 0) status = "No match. Check the spelling, or add the record first.";

  return (
    <div className="relative">
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-invalid={invalid}
        // "Change" swaps the picked choice for this box: typing starts at once.
        autoFocus={!!value}
        aria-describedby={describedBy}
        aria-activedescendant={open && shown[active] ? `${listId}-${active}` : undefined}
        autoComplete="off"
        className={cn(inputClass, "pr-9")}
        placeholder={placeholder ?? (search ? "Type to search" : "Type to filter, or pick from the list")}
        value={text}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => {
          setText(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((a) => Math.min(a + 1, shown.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter" && open && shown[active]) {
            e.preventDefault();
            choose(shown[active]);
          } else if (e.key === "Escape") setOpen(false);
        }}
      />
      <ChevronDownIcon aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 size-4 text-muted-foreground" />
      {open && (
        <ul id={listId} role="listbox" className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-md border border-border bg-card py-1 shadow-lg">
          {value && (
            <li role="option" aria-selected={false} className="cursor-pointer px-3 py-2 text-note text-muted-foreground hover:bg-accent" onMouseDown={() => (onChange(""), setOpen(false))}>
              Clear the choice
            </li>
          )}
          {status && <li className="px-3 py-2 text-note text-muted-foreground">{status}</li>}
          {shown.map((o, i) => (
            <li
              key={o.value}
              ref={i === active ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={o.value === value}
              className={cn("cursor-pointer px-3 py-2 text-note hover:bg-accent", i === active && "bg-accent")}
              onMouseDown={(e) => (e.preventDefault(), choose(o))}
            >
              <span className="block">{o.label}</span>
              {o.hint && <span className="block text-row-meta text-muted-foreground">{o.hint}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
