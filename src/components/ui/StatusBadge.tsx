import Image from "next/image";

/** Status of a promise or work. The badge is drawn in Figma for these three; "stalled" appears only in the split bar. */
export type BadgeStatus = "done" | "progress" | "idle";

const styles: Record<BadgeStatus, { tint: string; ink: string; icon: string }> = {
  done: { tint: "bg-status-done-tint", ink: "text-status-done-ink", icon: "/assets/icons/status/check.svg" },
  progress: { tint: "bg-status-progress-tint", ink: "text-status-progress-ink", icon: "/assets/icons/status/clock.svg" },
  idle: { tint: "bg-status-idle-tint", ink: "text-status-idle-ink", icon: "/assets/icons/status/idle.svg" },
};

/**
 * Figma "Status badge" (34:47), Icon kind: 30 px pill, pl 10 / pr 12, gap 7, 17 px icon, 13.5/20 bold label.
 * A status changes only when an official document is linked.
 */
export function StatusBadge({ status, label }: { status: BadgeStatus; label: string }) {
  const s = styles[status];
  return (
    <span className={`flex h-[30px] shrink-0 items-center justify-center gap-[7px] rounded-pill pr-3 pl-2.5 ${s.tint}`}>
      <Image src={s.icon} alt="" width={17} height={17} unoptimized className="shrink-0" />
      <span className={`text-[13.5px] leading-[20px] font-bold whitespace-nowrap ${s.ink}`}>{label}</span>
    </span>
  );
}
