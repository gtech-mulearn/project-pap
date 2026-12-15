import type { ArtScene } from "./art.types";

/**
 * Figma 05 hero art (595:52691): palms on sand, in Figma drawing order. Scene units = Figma px (789.022 × 545.399).
 * The sun's rays turn, the cloud drifts and both crowns sway; the falling coconut is drawn in PalmArt.
 */
export const SEAT_PALM: ArtScene = {
  width: 789.022,
  height: 545.399,
  groups: [
    {
      motion: "spin",
      origin: [85.154, 171.554],
      parts: [{ src: "/art/seat/sun-rays.svg", box: [-3.115, 87.438, 176.538, 168.232] }],
    },
    { parts: [{ src: "/art/seat/palm-base-a.svg" }] },
    {
      motion: "drift",
      parts: [{ src: "/art/seat/cloud.svg", box: [413.657, 90.414, 144.924, 61.461] }],
    },
    {
      motion: "crown",
      origin: [305.308, 187.5],
      parts: [{ src: "/art/seat/crown1.svg", box: [98.135, -2.597, 414.346, 211.223] }],
    },
    { parts: [{ src: "/art/seat/palm-base-b.svg" }] },
    {
      motion: "crown",
      origin: [645.922, 291.7],
      parts: [{ src: "/art/seat/crown2.svg", box: [500.226, 157.327, 291.392, 149.331] }],
    },
  ],
};

/** Where the dropped coconut starts, under the first crown (scene units). */
export const COCONUT = { cx: 303, cy: 180, r: 20.75 };

/**
 * Figma 04c hero art (595:51598): the halwa stall on SM Street. Scene units = Figma px (920 × 418).
 * The yellow streaks rock; a tap lifts out the orange slice.
 */
export const KOZHIKODE_HALWA: ArtScene = {
  width: 920,
  height: 418,
  groups: [
    { parts: [{ src: "/art/district/kozhikode/halwa-base.svg" }] },
    { motion: "rock", origin: [120, 140], parts: [{ src: "/art/district/kozhikode/halwa-streaks.svg" }] },
    { name: "slice", origin: [717, 247], parts: [{ src: "/art/district/kozhikode/halwa-slice.svg" }] },
  ],
};
