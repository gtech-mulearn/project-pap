"use client";

import { useCallback, useRef } from "react";

const DOUBLE_TAP_MS = 400;

/** Tells whether a tap on `id` is the second of a double tap. Counted here, as not every touch browser sends `dblclick`. */
export function useDoubleTap(): (id: string) => boolean {
  const last = useRef({ id: "", at: -Infinity });
  return useCallback((id) => {
    const at = performance.now();
    const twice = last.current.id === id && at - last.current.at < DOUBLE_TAP_MS;
    last.current = { id, at: twice ? -Infinity : at };
    return twice;
  }, []);
}
