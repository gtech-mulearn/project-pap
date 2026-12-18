"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ComponentProps } from "react";
import { MaveliRunner } from "@/components/art";
import { cn } from "@/lib/utils";

const RELOAD_ID = "reload-loading-screen";
/** v6 prototype: the reload screen stays at least this long (300 ms with reduced motion), then fades out in 450 ms. */
const MIN_SHOW_MS = 1500;
const MIN_SHOW_REDUCED_MS = 300;
const FADE_MS = 450;
/** Fonts that never load don't hold the screen longer than this. */
const FONT_WAIT_MS = 2500;
// Runs while the HTML is parsed, before the first paint: show the screen only when the browser reloaded the page.
const SHOW_ON_RELOAD = `if(performance.getEntriesByType("navigation")[0]?.type==="reload")document.getElementById("${RELOAD_ID}").hidden=false`;

// How many main loading screens are on screen now. The header's page-change Maveli (NavRunner) stays still while
// any is, so only one Maveli runs at a time.
let active = 0;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** True while a main loading screen is on screen. */
export function useMainLoaderActive() {
  return useSyncExternalStore(subscribe, () => active > 0, () => false);
}

// Layout effect: the count changes before the browser paints, so the header Maveli never shows for a frame.
function useHoldMainLoader(on: boolean) {
  useLayoutEffect(() => {
    if (!on) return;
    active++;
    listeners.forEach((listener) => listener());
    return () => {
      active--;
      listeners.forEach((listener) => listener());
    };
  }, [on]);
}

/**
 * States 01c · Loading screen (Figma 595:22919, needed/ screen recording): Maveli runs right on a scrolling dashed
 * road, kicking up dust, over the line in both languages and a double gold rule. Covers the whole screen.
 */
function Screen({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "fixed inset-0 z-50 flex flex-col items-center justify-center bg-background px-4",
        className,
      )}
      {...props}
    >
      {/* The picture faces left; the recording runs him to the right. */}
      <MaveliRunner dust className="w-45 -scale-x-100" />
      {/* The road tucks 4px under his feet, as in the prototype. */}
      <span
        aria-hidden="true"
        className="-mt-1 h-1 w-65 bg-maveli-road motion-safe:animate-maveli-road"
      />

      <p className="mt-6 flex flex-col items-center gap-2.75 text-center">
        <b lang="en" className="text-loader-title text-foreground">
          Loading public records
        </b>
        <span lang="ml" className="text-district-caption text-muted-foreground">
          പൊതുരേഖകൾ ലോഡ് ചെയ്യുന്നു
        </span>
      </p>
      <span
        aria-hidden="true"
        className="mt-4 h-2 w-80 max-w-full border-y-[2.5px] border-(--kasavu-gold)"
      />
    </div>
  );
}

/** While a page's data is loading (loading.tsx): fades in after 300 ms, so a fast page never flashes it. */
export function LoadingScreen() {
  useHoldMainLoader(true);
  return <Screen className="motion-safe:animate-loader-in" />;
}

/**
 * On a browser reload (Cmd+R or Cmd+Shift+R; browsers can't tell them apart): shown from the first paint until the
 * fonts are ready and at least 1.5 s has passed, then fades out. Never shown on a first visit or a link click.
 */
export function ReloadLoadingScreen() {
  const ref = useRef<HTMLDivElement>(null);
  // "checking": rendered hidden until the effect sees whether the reload script showed it.
  const [state, setState] = useState<"checking" | "showing" | "fading" | "gone">("checking");
  useHoldMainLoader(state === "showing" || state === "fading");

  useEffect(() => {
    const screen = ref.current;
    if (!screen || screen.hidden) {
      setState("gone");
      return;
    }
    setState("showing");
    const start = performance.now();
    const minMs = matchMedia("(prefers-reduced-motion: reduce)").matches ? MIN_SHOW_REDUCED_MS : MIN_SHOW_MS;
    let timer: ReturnType<typeof setTimeout>;
    Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, FONT_WAIT_MS))]).then(() => {
      timer = setTimeout(() => {
        setState("fading");
        timer = setTimeout(() => setState("gone"), FADE_MS);
      }, Math.max(0, minMs - (performance.now() - start)));
    });
    return () => clearTimeout(timer);
  }, []);

  if (state === "gone") return null;
  return (
    <>
      {/* hidden is flipped by the script below before React hydrates; suppress the expected attribute mismatch. */}
      <Screen
        id={RELOAD_ID}
        ref={ref}
        hidden
        suppressHydrationWarning
        className={cn("transition-opacity duration-450", state === "fading" && "opacity-0")}
      />
      <script dangerouslySetInnerHTML={{ __html: SHOW_ON_RELOAD }} />
    </>
  );
}
