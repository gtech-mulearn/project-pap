import type { PromiseStatus } from "@/lib/api/types";
import type { MessageKey } from "@/lib/i18n";

/** Figma 13b order: the four states of the design first, then the two the API adds (promises and works share them). */
export const RECORD_STATUS_ORDER: readonly PromiseStatus[] = [
  "completed",
  "in_progress",
  "no_record",
  "stalled",
  "modified",
  "dropped",
];

/**
 * Label and colours (tokens.json color/status) for each promise or work status.
 * shortcut: Figma has no colours for "modified" and "dropped"; they use the not-started neutrals until it does.
 */
export const RECORD_STATUS: Record<PromiseStatus, { label: MessageKey; badge: string; dot: string; bar: string }> = {
  completed: { label: "mla.completed", badge: "bg-status-done-bg text-status-done-fg", dot: "bg-status-done-fg", bar: "bg-status-bar-done" },
  in_progress: {
    label: "mla.in_progress",
    badge: "bg-status-progress-bg text-status-progress-fg",
    dot: "bg-status-progress-fg",
    bar: "bg-status-bar-progress",
  },
  no_record: {
    // The API has no official document for it yet: that is not the same as "Not started" (#35).
    label: "mla.no_official_record_yet",
    badge: "bg-status-notstarted-bg text-status-notstarted-fg",
    dot: "bg-status-notstarted-fg",
    bar: "bg-status-bar-notstarted",
  },
  stalled: {
    label: "mla.stalled",
    badge: "bg-status-stalled-bg text-status-stalled-fg",
    dot: "bg-status-stalled-fg",
    bar: "bg-status-bar-stalled",
  },
  modified: {
    label: "person.status_modified",
    badge: "bg-status-notstarted-bg text-status-notstarted-fg",
    dot: "bg-status-notstarted-fg",
    bar: "bg-status-bar-notstarted",
  },
  dropped: {
    label: "person.status_dropped",
    badge: "bg-status-notstarted-bg text-status-notstarted-fg",
    dot: "bg-status-notstarted-fg",
    bar: "bg-status-bar-notstarted",
  },
};
