/** Figma "Pill": a non-interactive fact on a white pill (04 hero: "2 municipalities"). */
export function Pill({ children }: { children: string }) {
  return (
    <span className="flex shrink-0 items-center gap-2 overflow-hidden rounded-pill border border-cream-500 bg-surface px-3 py-1.5">
      <span className="t-strong whitespace-nowrap text-ink">{children}</span>
    </span>
  );
}
