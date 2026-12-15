"use client";

import { useMediaQuery } from "./use-media-query";

/** True when the system asks for reduced motion. Server render assumes motion is reduced. */
export function useReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)", true);
}
