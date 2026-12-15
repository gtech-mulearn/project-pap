import Link from "next/link";
import { StatusBadge, type BadgeStatus } from "@/components/ui/StatusBadge";
import { VerifyMark } from "@/components/ui/VerifyMark";

type PromiseRowProps = {
  href: string;
  topic: string;
  status: BadgeStatus;
  statusLabel: string;
  title: string;
  evidence: string;
  /** Hidden text for the Verify mark beside the row; the mark is shown only when this is set. */
  verifyLabel?: string;
};

/**
 * Figma "Promise row" (46:99): white card, r 24, p 16, gap 8 — topic (Label/Caps) + Status badge, title
 * (Body/Strong), evidence (Caption). "Promise with verify mark": the row then shares its line with a Verify mark (gap 8).
 */
export function PromiseRow({ href, topic, status, statusLabel, title, evidence, verifyLabel }: PromiseRowProps) {
  const card = (
    <Link
      href={href}
      className="flex w-full min-w-px flex-1 flex-col items-start gap-2 rounded-lg border border-line-soft bg-surface p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
    >
      <span className="flex w-full items-center gap-2">
        <span className="t-label min-w-px flex-1 text-label">{topic}</span>
        <StatusBadge status={status} label={statusLabel} />
      </span>
      <span className="t-strong w-full text-ink">{title}</span>
      <span className="t-caption w-full text-muted-foreground">
        {evidence}
        {verifyLabel && <span className="sr-only"> ({verifyLabel})</span>}
      </span>
    </Link>
  );

  if (!verifyLabel) return card;
  return (
    <div className="flex w-full items-center gap-2">
      {card}
      <VerifyMark />
    </div>
  );
}
