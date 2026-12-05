"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

type Tab = {
  label: string;
  /** Content shown while the tab is selected (server-rendered; every panel is in the HTML, the others hidden). */
  panel: ReactNode;
};

type TabsProps = {
  /** Accessible name of the tab list. */
  label: string;
  tabs: Tab[];
  /** Tab selected when the page opens. */
  defaultIndex?: number;
  /** Classes of each panel (it sits between the tab row and the next block, so it repeats the page's layout gap). */
  panelClassName?: string;
};

/**
 * Figma "v5/Tab" (145:42 / 145:44) row: tabs px 16 / py 12, gap 8. Selected: Body/Strong ink with a 3 px ink
 * bottom border; unselected: muted. Switching changes the panel in place (no navigation). WAI-ARIA tabs pattern:
 * only the selected tab is in the Tab order; Left/Right/Home/End move between tabs and select them.
 */
export function Tabs({ label, tabs, defaultIndex = 0, panelClassName = "" }: TabsProps) {
  const [selected, setSelected] = useState(defaultIndex);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();

  const select = (i: number) => {
    setSelected(i);
    refs.current[i]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const last = tabs.length - 1;
    const next = { ArrowRight: selected === last ? 0 : selected + 1, ArrowLeft: selected === 0 ? last : selected - 1, Home: 0, End: last }[
      e.key
    ];
    if (next === undefined) return;
    e.preventDefault();
    select(next);
  };

  return (
    <>
      <div role="tablist" aria-label={label} className="flex w-full flex-wrap content-start items-start gap-2">
        {tabs.map((t, i) => {
          const current = i === selected;
          return (
            <button
              key={t.label}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={current}
              aria-controls={`${id}-panel-${i}`}
              tabIndex={current ? 0 : -1}
              onClick={() => setSelected(i)}
              onKeyDown={onKeyDown}
              className={`flex shrink-0 cursor-pointer flex-col items-start px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label ${
                current ? "border-b-3 border-ink" : ""
              }`}
            >
              <span className={`t-strong whitespace-nowrap ${current ? "text-ink" : "text-muted-foreground"}`}>{t.label}</span>
            </button>
          );
        })}
      </div>
      {tabs.map((t, i) => (
        <div
          key={t.label}
          role="tabpanel"
          id={`${id}-panel-${i}`}
          aria-labelledby={`${id}-tab-${i}`}
          hidden={i !== selected}
          className={panelClassName}
        >
          {t.panel}
        </div>
      ))}
    </>
  );
}
