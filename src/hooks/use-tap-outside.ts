"use client";

import { useEffect, useRef } from "react";

/** Calls `onOutside` for a tap or click on anything that is not in an element matching `inside`. */
export function useTapOutside(inside: string, onOutside: () => void) {
  const latest = useRef(onOutside);
  useEffect(() => {
    latest.current = onOutside;
  });
  useEffect(() => {
    const onClick = ({ target }: MouseEvent) => {
      if (target instanceof Element && !target.closest(inside)) latest.current();
    };
    // Capture: before React's own handlers, which may take the tapped button off the page.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [inside]);
}
