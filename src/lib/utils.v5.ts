import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge with this theme's custom scales, so cn() treats them as the same group as the built-in ones:
 * text-title replaces text-sm (font size, not a colour), rounded-pill replaces rounded-md, shadow-rest replaces shadow-sm.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["display", "h2", "title", "strong", "caption", "badge"],
      radius: ["pill"],
      shadow: ["rest"],
    },
    // The t-* type utilities (globals.css) set the font size: t-caption replaces a primitive's text-sm.
    classGroups: {
      "font-size": [{ t: ["display", "h2", "title", "body", "strong", "label", "caption"] }],
    },
  },
});

/** Joins class names (clsx) and resolves conflicting Tailwind classes, the later one winning (tailwind-merge). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
