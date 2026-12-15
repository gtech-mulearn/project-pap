import { Badge } from "@/components/ui";
import type { LiveTagProps } from "./badges.types";

/** Figma span.livetag: the pink "pilot, live now" tag, on the district card and the district page. */
export function LiveTag({ children, className }: LiveTagProps) {
  return (
    <Badge variant="live" className={className}>
      <span aria-hidden="true" className="size-3.5 rounded-full bg-live-foreground/50" />
      {children}
    </Badge>
  );
}
