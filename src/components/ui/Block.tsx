import type { ReactNode } from "react";

type BlockProps = {
  title: string;
  children: ReactNode;
  className?: string;
};

/**
 * Figma "Block": white card with cream border and Shadow/1 Rest, a "Head"
 * (Heading/Title) and content. Desktop p 24 / gap 16, phone p 16 / gap 12.
 */
export function Block({ title, children, className = "" }: BlockProps) {
  return (
    <section
      className={`flex w-full flex-col items-start gap-3 overflow-hidden rounded-md border border-cream-500 bg-surface p-4 shadow-rest desktop:gap-4 desktop:p-6 ${className}`}
    >
      <div className="flex w-full items-center gap-3">
        <h2 className="t-title min-w-px flex-1 text-ink">{title}</h2>
      </div>
      {children}
    </section>
  );
}
