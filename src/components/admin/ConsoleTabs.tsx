"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ConsoleTab = { key: string; label: string; count?: number; panel: ReactNode };

/**
 * The staff console's tabs (WAI-ARIA tabs pattern), as buttons with counts. A panel is first drawn when its tab is
 * opened and then kept, so a half-filled form survives a look at another tab. The page holds the chosen tab.
 */
export function ConsoleTabs({ label, tabs, value, onChange }: { label: string; tabs: ConsoleTab[]; value: string; onChange: (key: string) => void }) {
  const id = useId();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const current = tabs.find((t) => t.key === value) ?? tabs[0];
  const [opened, setOpened] = useState<Set<string>>(() => new Set([current.key]));
  if (!opened.has(current.key)) setOpened(new Set([...opened, current.key]));

  const onKeyDown = (e: KeyboardEvent) => {
    const at = tabs.indexOf(current);
    const next = { ArrowRight: (at + 1) % tabs.length, ArrowLeft: (at - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    onChange(tabs[next].key);
    refs.current[tabs[next].key]?.focus();
  };

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const chosen = t === current;
          return (
            <button
              key={t.key}
              ref={(el) => {
                refs.current[t.key] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${t.key}`}
              aria-selected={chosen}
              aria-controls={`${id}-panel-${t.key}`}
              tabIndex={chosen ? 0 : -1}
              onClick={() => onChange(t.key)}
              onKeyDown={onKeyDown}
              className={cn(
                "inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border-2 border-border px-4 text-note font-bold whitespace-nowrap",
                chosen ? "bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
              )}
            >
              {t.label}
              {t.count !== undefined && <span className={cn("text-row-meta font-normal", !chosen && "text-muted-foreground")}>{t.count.toLocaleString("en-IN")}</span>}
            </button>
          );
        })}
      </div>
      {tabs.map((t) => (
        <div key={t.key} role="tabpanel" id={`${id}-panel-${t.key}`} aria-labelledby={`${id}-tab-${t.key}`} hidden={t !== current}>
          {opened.has(t.key) && t.panel}
        </div>
      ))}
    </div>
  );
}
