import { cn } from "@/lib/utils";
import type { OlaBoardProps } from "./records.types";

/** One wooden rod of the ola board, with its two pins. */
function Rod({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute inset-x-0 z-10 flex h-4 items-center justify-between rounded-full border-2 border-border bg-ola-wood bg-linear-to-b from-white/20 to-black/15 px-1.5",
        className,
      )}
    >
      <span className="size-1.75 rounded-full bg-ola-pin" />
      <span className="size-1.75 rounded-full bg-ola-pin" />
    </span>
  );
}

/**
 * Figma V6/Source card and Source document (ola): a palm-leaf sheet between two wooden rods, a red cord hanging
 * down its left edge to a gold bead, and a hard shadow.
 */
export function OlaBoard({ children, className }: OlaBoardProps) {
  return (
    <div className={cn("relative pt-1.5 pb-7", className)}>
      <Rod className="top-0" />
      <div className="relative ml-1 border-2 border-border bg-ola py-6 pr-5 pl-9 shadow-[6px_6px_0_var(--border)] desk:pr-6 desk:pl-12">
        {children}
      </div>
      <Rod className="bottom-5" />
      <span aria-hidden="true" className="absolute top-1.5 bottom-1 left-5 w-0 border-l-2 border-dashed border-ola-cord" />
      <span aria-hidden="true" className="absolute bottom-0 left-3.5 size-3.25 rounded-full border-2 border-border bg-icon-accent" />
    </div>
  );
}

/** The official reference on its leaf tag (Figma span.olaleaf). */
export function OlaTag({ code, className }: { code: string; className?: string }) {
  return (
    <span
      className={cn(
        "relative -ml-7 inline-flex h-7 max-w-full items-center gap-3 rounded-full border-2 border-border bg-ola-tag pr-4 pl-2 shadow-[0_2px_0_var(--ola-ink)] desk:-ml-10",
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.75 shrink-0 rounded-full bg-ola-pin" />
      <code className="truncate font-mono text-[13px] font-bold text-ola-ink">{code}</code>
    </span>
  );
}

/** The record's kind on a black chip (Figma span.stype). */
export function KindChip({ label }: { label: string }) {
  return <span className="inline-flex h-5.75 items-center rounded-full bg-foreground px-2.5 text-xs font-bold text-card">{label}</span>;
}
