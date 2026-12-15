import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The theme's text styles (globals.css --text-*) are font sizes; without this, tailwind-merge
// reads "text-button" as a colour and drops "text-primary-foreground" next to it.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "home-title",
            "home-title-phone",
            "ml-title",
            "district-name",
            "lead",
            "brand",
            "body",
            "ml-body",
            "row-title",
            "button",
            "ml-name",
            "chip",
            "note",
            "badge",
            "row-meta",
            "caption",
            "mark",
            "district-title",
            "district-title-phone",
            "district-caption",
            "panel-title",
            "menu-title",
            "glance-label",
          ],
        },
      ],
      shadow: [{ shadow: ["hard-xs", "hard-m", "hard-l", "badge-inset", "card-hover"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
