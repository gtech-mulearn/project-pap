"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

export type ElectionFilterOption = { key: string; label: string; href: string };

type ElectionFilterProps = {
  /** Accessible name ("Election"). */
  label: string;
  options: ElectionFilterOption[];
  /** Key of the selected option. */
  current: string;
};

/**
 * 03 election filter (not in Figma; awaiting owner approval). The closed control is the header location pill's
 * look ("Ernakulam ▾", LocationPill): white pill, cream-500 border, Body/Strong ink, muted ▾. The open list uses the
 * Block card look. Each option is a link (`?election=…`), so the choice survives refresh and can be shared, and the
 * list works without JavaScript; the script only closes it on an outside click, Escape or a choice.
 */
export function ElectionFilter({ label, options, current }: ElectionFilterProps) {
  const ref = useRef<HTMLDetailsElement>(null);
  const selected = options.find((o) => o.key === current) ?? options[0];

  useEffect(() => {
    const close = () => ref.current?.removeAttribute("open");
    const onPointer = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && ref.current?.open) {
        close();
        ref.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <details ref={ref} className="relative">
      <summary
        aria-label={`${label}: ${selected.label}`}
        className="flex shrink-0 cursor-pointer list-none items-center gap-2 overflow-hidden rounded-pill border border-cream-500 bg-surface py-2 pr-4 pl-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label [&::-webkit-details-marker]:hidden"
      >
        <span className="t-strong whitespace-nowrap text-ink">{selected.label}</span>
        {/* Same glyph and box as LocationPill (next/font's Latin subset lacks U+25BE) */}
        <span aria-hidden className="font-latin t-strong flex w-[6px] justify-center whitespace-nowrap text-muted">
          ▾
        </span>
      </summary>
      <ul
        aria-label={label}
        className="absolute top-full right-0 z-10 mt-2 flex w-max max-w-[calc(100vw-32px)] flex-col gap-1 rounded-md border border-cream-500 bg-surface p-2 shadow-rest"
      >
        {options.map((o) => {
          const isCurrent = o.key === selected.key;
          return (
            <li key={o.key}>
              <Link
                href={o.href}
                scroll={false}
                aria-current={isCurrent ? "true" : undefined}
                onClick={() => ref.current?.removeAttribute("open")}
                className={`flex rounded-sm px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label ${
                  isCurrent ? "t-strong bg-page text-ink" : "t-body text-body hover:bg-page"
                }`}
              >
                {o.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
