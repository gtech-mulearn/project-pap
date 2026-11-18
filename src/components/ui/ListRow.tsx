import Link from "next/link";
import { TileIcon, type TileIconName } from "@/components/ui/TileIcon";
import { ChevIcon } from "@/components/ui/ChevIcon";

type ListRowProps = {
  href: string;
  icon: TileIconName;
  label: string;
  title: string;
  caption: string;
};

/** Figma "List row" (46:75): one result or link — tile icon, Label/Caps, title, caption, chevron. */
export function ListRow({ href, icon, label, title, caption }: ListRowProps) {
  return (
    <Link
      href={href}
      className="flex w-full items-center gap-3 rounded-lg border border-line-soft bg-surface p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
    >
      <TileIcon icon={icon} size={40} />
      <div className="flex min-w-px flex-1 flex-col items-start gap-1 overflow-hidden text-left">
        <p className="t-label w-full text-label">{label}</p>
        <p className="t-strong w-full text-ink">{title}</p>
        <p className="t-caption w-full text-muted">{caption}</p>
      </div>
      <ChevIcon direction="right" />
    </Link>
  );
}
