import type { VariantProps } from "class-variance-authority";
import type { Lang } from "@/lib/i18n";
import type { CurrentOffice, PersonOverview } from "@/lib/person";
import type { avatarVariants } from "./avatar.variants";

export type PersonAvatarProps = VariantProps<typeof avatarVariants> & {
  /** Initials, or a count (the local bodies rung), shown when there is no photo. */
  fallback: string;
  /** Photo link; its alt is the person's name (accessibility README 13). */
  photo?: string | null;
  name?: string;
  className?: string;
};

export type InChargeLadderProps = {
  lang: Lang;
  person: PersonOverview;
  className?: string;
};

export type OfficeSourcesProps = {
  lang: Lang;
  sources: CurrentOffice["sources"];
  className?: string;
};

export type PersonHeaderProps = {
  lang: Lang;
  person: PersonOverview;
  className?: string;
};
