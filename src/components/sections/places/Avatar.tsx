import { AvatarPhoto } from "@/components/ui/AvatarPhoto";
import { cn } from "@/lib/utils";
import type { AvatarProps } from "./places.types";

/** Figma avatar fills by office; counts ("42") and unknown offices are cream. */
const FILL: Partial<Record<string, string>> = {
  MP: "bg-avatar-mp",
  ML: "bg-avatar-ml",
  CH: "bg-avatar-ch",
  MY: "bg-avatar-my",
  PR: "bg-avatar-pr",
  WC: "bg-avatar-wc",
  WM: "bg-avatar-wc",
};

/** An office's initials in a circle, with the person's photo over them when the API has one. */
export function Avatar({ text, photo, className }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-border text-chip",
        FILL[text] ?? "bg-secondary",
        className,
      )}
    >
      {text}
      {photo && <AvatarPhoto src={photo} />}
    </span>
  );
}
