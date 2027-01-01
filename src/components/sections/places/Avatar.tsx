import { UserIcon } from "lucide-react";
import { AvatarPhoto } from "@/components/ui/AvatarPhoto";
import { initials } from "@/lib/text";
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

/**
 * A person's initials in a circle in the colour of their office (`text`, its code), with their photo over them when the
 * API has one; a person icon when `name` is empty. Without a `name`, `text` itself shows: a count ("42").
 */
export function Avatar({ text, name, photo, className }: AvatarProps & { name?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-border text-chip",
        FILL[text] ?? "bg-secondary",
        className,
      )}
    >
      {name === undefined ? text : initials(name) || <UserIcon className="size-5" />}
      {photo && <AvatarPhoto src={photo} />}
    </span>
  );
}
