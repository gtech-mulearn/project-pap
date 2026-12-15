import { cn } from "@/lib/utils";
import type { RecordBadgeProps } from "./records.types";

const tones = {
  done: "bg-badge-done-bg text-badge-done-fg",
  going: "bg-badge-going-bg text-badge-going-fg",
  idle: "bg-badge-idle-bg text-badge-idle-fg",
  stalled: "bg-badge-stalled-bg text-badge-stalled-fg",
} as const;

/** Figma span.badge (b-ok, b-go, b-ns, b-st): a dot and the status in its colour. */
export function RecordBadge({ status, label, className }: RecordBadgeProps) {
  return (
    <span className={cn("inline-flex h-6.5 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-badge whitespace-nowrap", tones[status], className)}>
      <span aria-hidden="true" className="size-2.75 rounded-full bg-current" />
      {label}
    </span>
  );
}
