import Link from "next/link";
import { TileIcon, type TileIconName } from "@/components/ui/TileIcon";
import { ChevIcon } from "@/components/ui/ChevIcon";

type ListRowProps = {
  href: string;
  icon: TileIconName;
  /** Label/Caps line above the title (search results). Browse rows have none. */
  label?: string;
  title: string;
  caption: string;
  className?: string;
};

/** Figma "List row" (46:75): one result or link — tile icon, Label/Caps, title, caption, chevron. */
export function ListRow({ href, icon, label, title, caption, className = "w-full" }: ListRowProps) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-lg border border-line-soft bg-surface p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label ${className}`}
    >
      <TileIcon icon={icon} size={40} />
      <div className="flex min-w-px flex-1 flex-col items-start gap-1 overflow-hidden text-left">
        {label && <p className="t-label w-full text-label">{label}</p>}
        <p className="t-strong w-full text-ink">{title}</p>
        <p className="t-caption w-full text-muted-foreground">{caption}</p>
      </div>
      <ChevIcon direction="right" />
    </Link>
  );
}
