import type { Lang } from "@/lib/i18n";
import type { Office } from "@/lib/routes";

export type LanguageToggleProps = {
  lang: Lang;
  className?: string;
};

export type ShareButtonProps = {
  lang: Lang;
  /** Title for the share sheet. */
  title: string;
  className?: string;
};

export type PersonTabId = "overview" | "position" | "manifesto" | "projects" | "funds" | "sources" | "questions";

export type PersonTabsProps = {
  lang: Lang;
  /** The person's office: their pages live under /mla/[slug] or /mp/[slug]. */
  office: Office;
  slug: string;
  active: PersonTabId;
  /** Shown after the label when known ("Projects 29"); a tab with no count shows just its name. */
  counts?: Partial<Record<PersonTabId, number>>;
  /** Tabs this person's page does not have (an MP has no Niyamasabha tab). */
  omit?: PersonTabId[];
  className?: string;
};

export type CrumbItem = {
  label: string;
  /** Left out on the current page (the last crumb). */
  href?: string;
};

export type PageCrumbsProps = {
  lang: Lang;
  /** From the top (Kerala) down to the current page. */
  crumbs: CrumbItem[];
  className?: string;
};
