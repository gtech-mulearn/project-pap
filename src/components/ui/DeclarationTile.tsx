type DeclarationTileProps = {
  label: string;
  value: string;
  caption: string;
  className?: string;
};

/**
 * Figma "v5/Declaration tile" (145:17): one declared fact (education, assets, criminal cases).
 * Note background, cream border, r-sm, p 16, gap 4 — Label/Caps, Heading/Title, Caption.
 */
export function DeclarationTile({ label, value, caption, className = "" }: DeclarationTileProps) {
  return (
    <div
      className={`flex flex-col items-start gap-1 rounded-sm border border-border bg-note p-4 [overflow-wrap:break-word] ${className}`}
    >
      <p className="t-label whitespace-nowrap text-label">{label}</p>
      <p className="t-title w-full text-ink">{value}</p>
      <p className="t-caption w-full text-muted-foreground">{caption}</p>
    </div>
  );
}
