import { Badge } from "@/components/ui";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { RecordStatusBadgeProps } from "./badges.types";
import { RECORD_STATUS } from "./record-status";

/** Figma span.badge (13b, 13c): a promise's or a project's status, in words and colour, with a dot. */
export function RecordStatusBadge({ lang, status, className }: RecordStatusBadgeProps) {
  const style = RECORD_STATUS[status];
  return (
    <Badge variant="status" className={cn(style.badge, className)}>
      <span aria-hidden="true" className={cn("size-2 rounded-full", style.dot)} />
      {t(lang, style.label)}
    </Badge>
  );
}
