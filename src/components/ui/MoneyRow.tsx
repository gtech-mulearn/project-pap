import { VerifyMark } from "@/components/ui/VerifyMark";

type MoneyRowProps = {
  label: string;
  value: string;
  /** Hidden text announced after the value when the figure awaits verification (shows the "?" mark). */
  verifyLabel?: string;
};

/**
 * Figma "Money row" (05 Funds and debt).
 * Desktop: label (Body/Strong, fills) · value (Body/Regular) · Verify mark, one 24 px line, gap 8.
 * Phone: label, value and mark stacked, gap 4.
 */
export function MoneyRow({ label, value, verifyLabel }: MoneyRowProps) {
  return (
    <div className="flex w-full flex-col items-start gap-1 desktop:flex-row desktop:items-center desktop:gap-2">
      <p className="t-strong w-full text-ink desktop:w-auto desktop:min-w-px desktop:flex-1">{label}</p>
      <p className="t-body w-full text-body desktop:w-auto desktop:shrink-0 desktop:whitespace-nowrap">
        {value}
        {verifyLabel && <span className="sr-only"> ({verifyLabel})</span>}
      </p>
      {verifyLabel && <VerifyMark />}
    </div>
  );
}
