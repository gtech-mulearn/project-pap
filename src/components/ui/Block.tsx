import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type BlockProps = {
  /** Heading/Title in the "Head". Omit when the Figma Head is hidden (04 "Slot · Projects link"). */
  title?: string;
  /**
   * Item at the right of the Head: a link (05 "Funds and debt ›"), or plain text in the same style when
   * Figma gives it no target (14 "All 40 ›").
   */
  action?: { label: string; href?: string };
  /**
   * A control at the right end of the Head (03 election filter). Phone (<1024): on its own line under the title,
   * aligned right. A block with one does not clip its content, so the control's open menu is not cut off.
   */
  aside?: ReactNode;
  children: ReactNode;
  /** Anchor target, e.g. 04's "Local bodies" chain pill jumps here. */
  id?: string;
  className?: string;
};

/**
 * Figma "Block": white card with cream border and Shadow/1 Rest, a "Head"
 * (Heading/Title) and content. Desktop p 24 / gap 16, phone p 16 / gap 12.
 */
export function Block({ title, action, aside, children, id, className = "" }: BlockProps) {
  const hasAside = Boolean(aside);
  return (
    <section
      id={id}
      className={cn(
        "flex w-full flex-col items-start gap-3 rounded-md border border-cream-500 bg-surface p-4 shadow-rest desktop:gap-4 desktop:p-6",
        hasAside ? "overflow-visible" : "overflow-hidden",
        className,
      )}
    >
      {title && (
        <div className={cn("flex w-full items-center gap-3", hasAside && "flex-wrap desktop:flex-nowrap")}>
          <h2 className={cn("t-title min-w-px flex-1 text-ink", hasAside && "basis-full desktop:basis-auto")}>{title}</h2>
          {aside && <div className="ml-auto flex shrink-0 justify-end">{aside}</div>}
          {action && !action.href && <span className="t-strong shrink-0 whitespace-nowrap text-label">{action.label}</span>}
          {action?.href && (
            <Link
              href={action.href}
              className="t-strong shrink-0 whitespace-nowrap text-label focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
            >
              {action.label}
            </Link>
          )}
        </div>
      )}
      {children}
    </section>
  );
}
