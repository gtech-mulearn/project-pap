"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui";
import { cn } from "@/lib/utils";

/** `hint`: a quieter second line, shown in the open list only. */
export type Choice<T extends string = string> = { value: T; label: string; hint?: string };

/** The list cannot hold an empty value, so "Every type" and its like travel under this one. */
const EMPTY = "__empty__";

/**
 * The one drop-down of the staff console: a choice from a short list. Name it with a `Labelled` around it (same `id`)
 * or with `label`. `pill` is the compact form for toolbars. For records to search through, use SearchSelect.
 */
export function Picker<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
  placeholder = "Choose…",
  pill,
  className,
}: {
  id?: string;
  label?: string;
  value: T | "";
  options: Choice<T>[];
  onChange: (value: T) => void;
  /** Shown while nothing is chosen, when the options have no empty value. */
  placeholder?: string;
  pill?: boolean;
  className?: string;
}) {
  const hasEmpty = options.some((o) => o.value === "");
  return (
    <Select
      value={value === "" && hasEmpty ? EMPTY : value}
      onValueChange={(next) => {
        // The hidden form field can report a value of its own when the options change: only a listed one counts.
        const chosen = options.find((o) => (o.value || EMPTY) === next);
        if (chosen) onChange(chosen.value);
      }}
    >
      <SelectTrigger
        id={id}
        aria-label={label}
        className={cn(
          "h-10 min-w-0 focus-visible:-outline-offset-2 data-[state=open]:bg-accent [&>span]:min-w-0 [&>span]:truncate",
          pill ? "max-w-full text-note font-bold" : "w-full rounded-md pl-3 text-body font-normal",
          className,
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      {/* As wide as its longest option, so names stay on one line; never wider than the screen. */}
      <SelectContent align={pill ? "end" : "start"} collisionPadding={16} className="w-max! max-w-[min(28rem,calc(100vw-2rem))] min-w-(--radix-select-trigger-width)">
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value || EMPTY} hint={o.hint} className="cursor-pointer text-note outline-none! data-[state=checked]:font-bold">
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
