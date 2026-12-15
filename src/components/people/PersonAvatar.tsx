import { Avatar } from "radix-ui";
import { cn } from "@/lib/utils";
import { avatarVariants } from "./avatar.variants";
import type { PersonAvatarProps } from "./people.types";

/**
 * Figma V6/Avatar: a round photo with initials underneath until it loads (or when there is none).
 * Built on the Radix Avatar primitive that shadcn's Avatar wraps; ui/avatar.tsx is still the v5 copy.
 */
export function PersonAvatar({ fallback, photo, name, size, tone, className }: PersonAvatarProps) {
  return (
    <Avatar.Root className={cn(avatarVariants({ size, tone }), className)}>
      {photo && <Avatar.Image src={photo} alt={name ?? ""} className="size-full object-cover" />}
      <Avatar.Fallback aria-hidden={photo ? true : undefined}>{fallback}</Avatar.Fallback>
    </Avatar.Root>
  );
}
