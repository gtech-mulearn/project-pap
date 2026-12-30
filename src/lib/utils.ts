import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The theme's text styles (globals.css --text-*) are font sizes; without this, tailwind-merge
// reads "text-button" as a colour and drops "text-primary-foreground" next to it.
// The custom radii (globals.css --radius-*) are listed too, so "rounded-none" can replace "rounded-panel".
const twMerge = extendTailwindMerge({
  extend: {
    theme: { radius: ["panel", "tile", "row", "art", "bar"], spacing: ["control", "control-sm"] },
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
            "page-title",
            "menu-title",
            "glance-label",
            "person-name",
            "person-name-phone",
            "eyebrow",
            "section-heading",
            "office-title",
            "caps-label",
            "row-name",
            "list-title",
            "list-title-phone",
            "not-found-title",
            "record-title-phone",
            "stat-phone",
            "stat-card",
            "segment",
            "compact",
            "person-role",
            "mono",
            "tag",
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
