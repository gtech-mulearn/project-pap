import Image from "next/image";

export type SplitStatus = "done" | "progress" | "idle" | "stalled";

const bar: Record<SplitStatus, string> = {
  done: "bg-status-done",
  progress: "bg-status-progress",
  idle: "bg-status-idle",
  stalled: "bg-status-stalled",
};

/**
 * Figma "Status split" + "Legend" (14): a 12 px track (r 6) with one segment per status, 2 px apart, and a
 * wrapping legend of 10 px dots with Caption labels (gap 6 / 16). Each segment's share of the bar is its share
 * of the total; together they fill the whole track.
 */
export function StatusSplit({ segments }: { segments: { status: SplitStatus; count: number; label: string }[] }) {
  return (
    <>
      <div aria-hidden className="flex h-3 w-full items-start gap-0.5 overflow-hidden rounded-[6px] bg-track">
        {segments.map((s) => (
          <span key={s.status} className={`h-3 min-w-0 basis-0 ${bar[s.status]}`} style={{ flexGrow: s.count }} />
        ))}
      </div>
      <ul className="flex w-full flex-wrap content-start items-start gap-x-4 gap-y-1.5">
        {segments.map((s) => (
          <li key={s.status} className="flex shrink-0 items-center gap-2">
            <Image src={`/assets/icons/status/dot-${s.status}.svg`} alt="" width={10} height={10} unoptimized className="shrink-0" />
            <span className="t-caption whitespace-nowrap text-body">
              {s.label} {s.count}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
