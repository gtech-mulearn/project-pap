import type { DistrictSlug } from "@/data";
import type { Lang } from "@/lib/i18n";

export type HomeHeroProps = {
  lang: Lang;
};

export type HomeMapProps = {
  lang: Lang;
  className?: string;
};

export type PromptCardProps = {
  title: string;
  body: string;
  className?: string;
};

export type DistrictCardProps = {
  lang: Lang;
  slug: DistrictSlug;
  live: boolean;
  className?: string;
};
