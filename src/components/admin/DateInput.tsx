"use client";

import { CalendarIcon } from "lucide-react";
import { useRef, type ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { dmyToIso, isoToDmy } from "@/lib/staff/client";
import { Button } from "./Button";
import { inputClass } from "./parts";

/** A date typed day first (31-03-2026) or picked from the browser's calendar (D35). `value` is the typed text. */
export function DateInput({ id, value, onChange, className, ...props }: Omit<ComponentProps<"input">, "value" | "onChange" | "type"> & { id: string; value: string; onChange: (text: string) => void }) {
  const calendar = useRef<HTMLInputElement>(null);
  const iso = dmyToIso(value);
  return (
    <div className="relative">
      <input id={id} type="text" inputMode="numeric" autoComplete="off" placeholder="31-03-2026" {...props} className={cn(inputClass, "pr-11", className)} value={value} onChange={(e) => onChange(e.target.value)} />
      {/* Only its calendar is used: the box above is the field. */}
      <input ref={calendar} type="date" tabIndex={-1} aria-hidden className="pointer-events-none absolute right-2 bottom-0 size-px opacity-0" value={/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : ""} onChange={(e) => e.target.value && onChange(isoToDmy(e.target.value))} />
      <Button type="button" size="icon" variant="ghost" className="absolute top-1/2 right-1 -translate-y-1/2" aria-label="Pick the date from a calendar" onClick={() => calendar.current?.showPicker()}>
        <CalendarIcon aria-hidden className="size-4" />
      </Button>
    </div>
  );
}
