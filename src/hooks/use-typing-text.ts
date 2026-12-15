"use client";

import { useEffect, useState } from "react";
import { graphemes } from "@/lib/text";
import type { TypingOptions } from "./hooks.types";

/**
 * Types each text letter by letter, holds it, deletes it, then moves to the next, forever.
 * When `enabled` is false it returns the first text, complete and still.
 */
export function useTypingText(
  texts: readonly string[],
  enabled: boolean,
  { typeMs = 75, deleteMs = 35, holdMs = 1600 }: TypingOptions = {},
): string {
  const [state, setState] = useState({ index: 0, length: 0, deleting: false });
  const key = texts.join("\u0000");

  useEffect(() => {
    setState({ index: 0, length: 0, deleting: false });
  }, [key]);

  const letters = graphemes(texts[state.index % texts.length] ?? "");

  useEffect(() => {
    if (!enabled || texts.length === 0) return;
    const full = state.length >= letters.length;
    const delay = state.deleting ? deleteMs : full ? holdMs : typeMs;
    const timer = window.setTimeout(() => {
      setState((s) => {
        if (s.deleting) {
          return s.length <= 0
            ? { index: (s.index + 1) % texts.length, length: 0, deleting: false }
            : { ...s, length: s.length - 1 };
        }
        return full ? { ...s, deleting: true } : { ...s, length: s.length + 1 };
      });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [enabled, state, letters.length, texts.length, typeMs, deleteMs, holdMs]);

  if (!enabled) return texts[0] ?? "";
  return letters.slice(0, state.length).join("");
}
