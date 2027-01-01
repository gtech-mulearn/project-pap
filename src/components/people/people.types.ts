import type { VariantProps } from "class-variance-authority";
import type { Lang } from "@/lib/i18n";
import type { CurrentOffice, PersonOverview } from "@/lib/person";
import type { avatarVariants } from "./avatar.variants";

export type PersonAvatarProps = VariantProps<typeof avatarVariants> & {
  /** The person's English name, also on a Malayalam page (two Malayalam letters do not fit): its initials show without a photo. */
  name?: string;
  photo?: string | null;
  /** In place of a person: how many (the local bodies rung), or "—". */
  count?: string;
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
