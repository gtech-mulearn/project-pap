import Link from "next/link";
import { StatusBadge, type DotBadgeStatus } from "@/components/ui/StatusBadge";

type ProjectRowProps = {
  href: string;
  title: string;
  caption: string;
  status: DotBadgeStatus;
  statusLabel: string;
};

/**
 * Figma project row of the desktop 16 Projects frames (instances "go:17"): white row, cream border, r 12, p 16, gap 24 — title
 * (Body/Strong) and caption (Caption, muted) with gap 4, then a 200 px column holding the Dot status badge.
 * The whole row is one link (go:17). Phone 16 uses the List row instead.
 */
export function ProjectRow({ href, title, caption, status, statusLabel }: ProjectRowProps) {
  return (
    <Link
      href={href}
      className="flex w-full items-center gap-6 rounded-sm border border-border bg-surface p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
    >
      <span className="flex min-w-px flex-1 flex-col items-start gap-1 overflow-hidden">
        <span className="t-strong w-full text-ink">{title}</span>
        <span className="t-caption text-muted-foreground">{caption}</span>
      </span>
      <span className="flex w-[200px] shrink-0 flex-col items-start">
        <StatusBadge kind="dot" status={status} label={statusLabel} />
      </span>
    </Link>
  );
}
