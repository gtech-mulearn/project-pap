import { t } from "@/lib/i18n";
import type { MuLearnBadgeProps } from "./layout.types";

/** Figma V6/μLearn badge (558:8137). "μLearn" is never translated. */
export function MuLearnBadge({ lang }: MuLearnBadgeProps) {
  return (
    <a
      href="https://mulearn.org"
      className="inline-flex h-10 items-center gap-3.5 rounded-sm bg-badge-surface px-3.5 shadow-badge-inset"
    >
      <span className="text-caption text-badge-caption uppercase">{t(lang, "footer.poweredBy")}</span>
      <span lang="en" className="text-mark text-badge-mark">
        μLearn<span className="sr-only"> Foundation</span>
      </span>
    </a>
  );
}
