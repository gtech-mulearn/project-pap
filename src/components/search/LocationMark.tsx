import { PinIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { LocationMarkProps } from "./search.types";

/**
 * Figma V6/Location button (583:188), drawn without an action: what "use my location" should do
 * is not specified yet, so it is decorative until it is. Custom: a static icon disc, no shadcn primitive.
 */
export function LocationMark({ className }: LocationMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-border bg-secondary",
        className,
      )}
    >
      <PinIcon className="size-5.5" />
    </span>
  );
}
