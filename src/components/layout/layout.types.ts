import type { Lang } from "@/lib/i18n";

export type LangProps = {
  lang: Lang;
};

export type SiteHeaderProps = LangProps;
export type SiteFooterProps = LangProps;
export type BrandLinkProps = LangProps;
export type MuLearnBadgeProps = LangProps;
export type SkipLinkProps = LangProps & {
  /** id of the main landmark. */
  targetId: string;
};
