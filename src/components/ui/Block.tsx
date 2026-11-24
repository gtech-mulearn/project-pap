import Link from "next/link";
import type { ReactNode } from "react";

type BlockProps = {
  /** Heading/Title in the "Head". Omit when the Figma Head is hidden (04 "Slot · Projects link"). */
  title?: string;
  /**
   * Item at the right of the Head: a link (05 "Funds and debt ›"), or plain text in the same style when
   * Figma gives it no target (14 "All 40 ›").
   */
  action?: { label: string; href?: string };
  children: ReactNode;
  /** Anchor target, e.g. 04's "Local bodies" chain pill jumps here. */
  id?: string;
  className?: string;
};

/**
 * Figma "Block": white card with cream border and Shadow/1 Rest, a "Head"
 * (Heading/Title) and content. Desktop p 24 / gap 16, phone p 16 / gap 12.
 */
export function Block({ title, action, children, id, className = "" }: BlockProps) {
  return (
    <section
      id={id}
      className={`flex w-full flex-col items-start gap-3 overflow-hidden rounded-md border border-cream-500 bg-surface p-4 shadow-rest desktop:gap-4 desktop:p-6 ${className}`}
    >
      {title && (
        <div className="flex w-full items-center gap-3">
          <h2 className="t-title min-w-px flex-1 text-ink">{title}</h2>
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
