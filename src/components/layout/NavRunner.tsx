"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MaveliRunner } from "@/components/art";
import { liveCopy } from "@/data/live-copy";
import type { LangProps } from "./layout.types";

/** Longest run: a page that never arrives (network gone) stops the runner after this. */
const MAX_RUN_MS = 10_000;

/** A plain left click on a link to another page of this site (not a new tab, a download or the same address). */
function isPageChange(event: MouseEvent): boolean {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return false;
  }
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
  if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return false;
  const url = new URL(link.href);
  return url.origin === location.origin && (url.pathname !== location.pathname || url.search !== location.search);
}

/**
 * States 01d · Page change (Figma 595:22967): after a link is clicked, Maveli runs along the header's kasavu border
 * until the next page's address is shown.
 */
export function NavRunner({ lang }: LangProps) {
  const here = `${usePathname()}?${useSearchParams().toString()}`;
  const hereRef = useRef(here);
  // The address the run started from; the run ends once the address differs.
  const [from, setFrom] = useState<string | null>(null);
  const running = from === here;

  useEffect(() => {
    hereRef.current = here;
  }, [here]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (isPageChange(event)) setFrom(hereRef.current);
    };
    // Capture phase: Next's <Link> calls preventDefault in its own handler, which runs before a bubbling listener here.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setFrom(null), MAX_RUN_MS);
    return () => clearTimeout(timer);
  }, [running]);

  if (!running) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 -bottom-3.5 h-24 overflow-hidden">
      <p role="status" className="sr-only">
        {liveCopy.loading[lang]}
      </p>
      <MaveliRunner dust className="absolute bottom-0 left-0 w-27.5 motion-safe:animate-maveli-cross" />
    </div>
  );
}
