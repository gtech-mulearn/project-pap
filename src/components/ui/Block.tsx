import Link from "next/link";
import type { ReactNode } from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils.v5";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "./card.v5";

type BlockProps = {
  /** Heading/Title in the "Head". Omit when the Figma Head is hidden (04 "Slot · Projects link"). */
  title?: string;
  /**
   * Item at the right of the Head: a link (05 "Funds and debt ›"), or plain text in the same style when
   * Figma gives it no target (14 "All 40 ›").
   */
  action?: { label: string; href?: string };
  /** A control at the right end of the Head (03 election filter). Phone (<1024): on its own line, aligned right. */
  aside?: ReactNode;
  children: ReactNode;
  /** Anchor target, e.g. 04's "Local bodies" chain pill jumps here. */
  id?: string;
  className?: string;
};

/** The Head: title and the items at its right. With an aside, the aside wraps under the title on phone. */
const headVariants = cva("flex w-full items-center gap-3 px-0", {
  variants: { aside: { true: "flex-wrap desktop:flex-nowrap", false: "" } },
  defaultVariants: { aside: false },
});

const titleVariants = cva("min-w-px flex-1 text-title font-extrabold text-foreground", {
  variants: { aside: { true: "basis-full desktop:basis-auto", false: "" } },
  defaultVariants: { aside: false },
});

/** Head action text: Body/Strong in the link colour. */
const actionClass = "text-strong font-bold whitespace-nowrap text-primary";

/**
 * Figma "Block": white card with the border token and Shadow/1 Rest, a "Head" (Heading/Title) and content.
 * Desktop p 24 / gap 16, phone p 16 / gap 12. Built on the shadcn Card (a <section>, its title an <h2>).
 */
export function Block({ title, action, aside, children, id, className }: BlockProps) {
  const hasAside = Boolean(aside);
  return (
    <Card
      asChild
      id={id}
      className={cn(
        "w-full items-start gap-3 overflow-hidden rounded-md border-border bg-card p-4 shadow-rest desktop:gap-4 desktop:p-6",
        className,
      )}
    >
      <section>
        {title && (
          <CardHeader className={headVariants({ aside: hasAside })}>
            <CardTitle asChild className={titleVariants({ aside: hasAside })}>
              <h2>{title}</h2>
            </CardTitle>
            {aside && <CardAction className="ml-auto flex shrink-0 justify-end self-auto">{aside}</CardAction>}
            {action && (
              <CardAction className="flex shrink-0 self-auto">
                {action.href ? (
                  <Link
                    href={action.href}
                    className={cn(actionClass, "rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50")}
                  >
                    {action.label}
                  </Link>
                ) : (
                  <span className={actionClass}>{action.label}</span>
                )}
              </CardAction>
            )}
          </CardHeader>
        )}
        <CardContent className="flex w-full flex-col items-start gap-3 px-0 desktop:gap-4">{children}</CardContent>
      </section>
    </Card>
  );
}
