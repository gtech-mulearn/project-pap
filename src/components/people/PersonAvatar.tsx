import { UserIcon } from "lucide-react";
import { Avatar } from "radix-ui";
import { initials } from "@/lib/text";
import { cn } from "@/lib/utils";
import { avatarVariants } from "./avatar.variants";
import type { PersonAvatarProps } from "./people.types";

/**
 * Figma V6/Avatar: a round photo with the person's initials underneath until it loads (or when there is none); a person
 * icon without a name. The name is always printed beside it, so neither the photo nor the initials are read out (#237).
 * Built on the Radix Avatar primitive that shadcn's Avatar wraps.
 */
export function PersonAvatar({ count, photo, name, size, tone, className }: PersonAvatarProps) {
  return (
    <Avatar.Root className={cn(avatarVariants({ size, tone }), className)}>
      {photo && <Avatar.Image src={photo} alt="" className="size-full object-cover" />}
      <Avatar.Fallback aria-hidden={count === undefined || undefined}>
        {count ?? (initials(name ?? "") || <UserIcon aria-hidden="true" className="size-1/2" />)}
      </Avatar.Fallback>
    </Avatar.Root>
  );
}
