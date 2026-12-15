/** Figma "v5/Fact" (145:14): a small labelled value — Caption label over Body/Strong value, gap 4. */
export function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex shrink-0 flex-col items-start gap-1 whitespace-nowrap">
      <p className="t-caption text-muted-foreground">{label}</p>
      <p className="t-strong text-ink">{value}</p>
    </div>
  );
}
