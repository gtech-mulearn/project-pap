type FactProps = { label: string; value: string };

/** Figma "v5/Fact" (145:14): label (Caption, muted) over value (Body/Strong), gap 4; one line each. */
export function Fact({ label, value }: FactProps) {
  return (
    <div className="flex shrink-0 flex-col items-start gap-1 whitespace-nowrap">
      <p className="t-caption text-muted">{label}</p>
      <p className="t-strong text-ink">{value}</p>
    </div>
  );
}
