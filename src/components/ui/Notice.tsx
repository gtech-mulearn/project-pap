import { cn } from "@/lib/utils";

/**
 * A one-line status note about the data next to it, e.g. which election a list shows (03 election filter on /browse
 * and the Lok Sabha page). One look everywhere: Caption, muted. Becomes a shadcn Alert (variant "info") in the shadcn
 * setup PR.
 */
export function Notice({ children, className }: { children: string; className?: string }) {
  return (
    <p role="status" className={cn("t-caption w-full text-muted-foreground", className)}>
      {children}
    </p>
  );
}
