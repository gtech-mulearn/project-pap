import Image from "next/image";

/** Status of a promise or work with an Icon badge (detail pages). Figma draws the Icon kind for these three. */
export type BadgeStatus = "done" | "progress" | "idle";
/**
 * Status with a Dot badge (lists, 16 Projects). Figma draws the Dot kind for done, progress and stalled; "idle"
 * (API works with no official record yet, or dropped) uses the Icon kind's idle tint and ink, with the same 8 px dot.
 */
export type DotBadgeStatus = "done" | "progress" | "stalled" | "idle";

const iconStyles: Record<BadgeStatus, { tint: string; ink: string; icon: string }> = {
  done: { tint: "bg-status-done-tint", ink: "text-status-done-ink", icon: "/assets/icons/status/check.svg" },
  progress: { tint: "bg-status-progress-tint", ink: "text-status-progress-ink", icon: "/assets/icons/status/clock.svg" },
  idle: { tint: "bg-status-idle-tint", ink: "text-status-idle-ink", icon: "/assets/icons/status/idle.svg" },
};

const dotStyles: Record<DotBadgeStatus, { tint: string; ink: string; dot: string }> = {
  done: { tint: "bg-status-done-tint", ink: "text-status-done-ink", dot: "/assets/icons/status/badge-dot-done.svg" },
  progress: { tint: "bg-status-progress-tint", ink: "text-status-progress-ink", dot: "/assets/icons/status/badge-dot-progress.svg" },
  stalled: { tint: "bg-status-stalled-tint", ink: "text-status-stalled-ink", dot: "/assets/icons/status/badge-dot-stalled.svg" },
  idle: { tint: "bg-status-idle-tint", ink: "text-status-idle-ink", dot: "/assets/icons/status/badge-dot-idle.svg" },
};

type StatusBadgeProps =
  | { kind?: "icon"; status: BadgeStatus; label: string }
  | { kind: "dot"; status: DotBadgeStatus; label: string };

/**
 * Figma "Status badge" (34:47). "Icon kind on detail pages, Dot kind in lists."
 * Icon: 30 px pill, pl 10 / pr 12, gap 7, 17 px icon. Dot: 28 px pill, same padding, 8 px dot.
 * Label 13.5/20 bold in the status ink. A status changes only when an official document is linked.
 */
export function StatusBadge(props: StatusBadgeProps) {
  if (props.kind === "dot") {
    const s = dotStyles[props.status];
    return (
      <span className={`flex h-7 shrink-0 items-center justify-center gap-[7px] rounded-pill pr-3 pl-2.5 ${s.tint}`}>
        <Image src={s.dot} alt="" width={8} height={8} unoptimized className="shrink-0" />
        <span className={`text-[13.5px] leading-[20px] font-bold whitespace-nowrap ${s.ink}`}>{props.label}</span>
      </span>
    );
  }
  const s = iconStyles[props.status];
  return (
    <span className={`flex h-[30px] shrink-0 items-center justify-center gap-[7px] rounded-pill pr-3 pl-2.5 ${s.tint}`}>
      <Image src={s.icon} alt="" width={17} height={17} unoptimized className="shrink-0" />
      <span className={`text-[13.5px] leading-[20px] font-bold whitespace-nowrap ${s.ink}`}>{props.label}</span>
    </span>
  );
}
