import Link from "next/link";
import type { ReactNode } from "react";

type ChipProps = {
  href: string;
  children: ReactNode;
  className?: string;
};

/** Small white pill link with cream border (Figma "go:NN" chips, px 12 / py 6). */
export function Chip({ href, children, className = "" }: ChipProps) {
  return (
    <Link
      href={href}
      className={`t-strong flex shrink-0 items-center gap-2 whitespace-nowrap rounded-pill border border-cream-500 bg-surface px-3 py-1.5 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label ${className}`}
    >
      {children}
    </Link>
  );
}
