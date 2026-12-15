import { cva } from "class-variance-authority";

/** Figma V6/Avatar (564:8293): M 44 on rungs, XL 96 (76 on a phone) with a hard shadow in the person header. */
export const avatarVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-border font-bold text-foreground",
  {
    variants: {
      size: {
        m: "size-11 text-chip",
        xl: "size-19 text-2xl shadow-hard-m desk:size-24 desk:text-3xl",
      },
      tone: {
        person: "bg-avatar",
        alt: "bg-avatar-alt",
        muted: "bg-avatar-muted",
        mayor: "bg-avatar-my",
        chairperson: "bg-avatar-ch",
        president: "bg-avatar-pr",
        ward: "bg-avatar-wc",
      },
    },
    defaultVariants: { size: "m", tone: "person" },
  },
);

/** Each office's avatar fill (Figma 13 to 15c): an MLA yellow, an MP cyan, local body offices their place-page colours. */
export const OFFICE_TONE = {
  mla: "person",
  mp: "alt",
  mayor: "mayor",
  chairperson: "chairperson",
  president: "president",
  councillor: "ward",
  member: "ward",
} as const;
