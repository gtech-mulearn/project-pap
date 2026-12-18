"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useMainLoaderActive } from "@/components/api/LoadingScreen";
import { MaveliRunner } from "@/components/art";

// Outlives the header: a language switch rebuilds the [lang] layout and remounts this. False only on the first page
// of a full load, which the reload loading screen covers instead.
let pageShown = false;

/**
 * States 01d · Page change (Figma 595:22967): every time another page is shown (link, back, forward, language),
 * Maveli runs once along the header's kasavu border, from one end to the other. Skipped when motion is reduced. While
 * the main loading screen is up it waits: that Maveli comes first, so only one runs at a time.
 */
export function NavRunner() {
  const here = `${usePathname()}?${useSearchParams().toString()}`;
  const [shown, setShown] = useState(here);
  // Each run gets a new number, so a page change during a run restarts the crossing; 0 = not running.
  const [run, setRun] = useState(() => (pageShown ? 1 : 0));
  const loaderActive = useMainLoaderActive();
  // A crossing owed while the main loading screen is up; it runs once that screen is gone and the page is shown.
  const [waiting, setWaiting] = useState(false);

  // State updated while rendering (React's "previous value" pattern), so no frame shows two Maveli.
  if (shown !== here) {
    setShown(here);
    if (loaderActive) setWaiting(true);
    else setRun((n) => n + 1);
  }
  // A loading screen came up mid-crossing (a slow page): it takes over, and the crossing starts again after it.
  if (loaderActive && run) {
    setRun(0);
    setWaiting(true);
  }
  if (!loaderActive && waiting) {
    setWaiting(false);
    setRun((n) => n + 1);
  }

  useEffect(() => {
    pageShown = true;
  }, []);

  if (!run) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -bottom-3.5 h-24 overflow-hidden motion-reduce:hidden">
      {/* The picture faces left: flip only the runner, so the crossing still goes left to right and he runs forward. */}
      <span
        key={run}
        className="absolute bottom-0 left-0 w-27.5 motion-safe:animate-maveli-cross"
        onAnimationEnd={(event) => event.target === event.currentTarget && setRun(0)}
      >
        <MaveliRunner dust className="-scale-x-100" />
      </span>
    </div>
  );
}
