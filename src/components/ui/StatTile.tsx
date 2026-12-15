import Link from "next/link";
import { TileIcon, type TileIconName } from "@/components/ui/TileIcon";

type StatTileProps = {
  icon: TileIconName;
  label: string;
  value: string;
  caption: string;
  /** Makes the whole tile a link (08 "Slot · Four records" / Activity tiles, go:NN). 03's glance tiles have none. */
  href?: string;
  className?: string;
};

/**
 * Figma "Stat tile" (35:49), used as "Glance tile" (03) and "Record tile" (08): one headline number with a
 * label and a context line. p 20, gap 12, r-lg, line-soft border, tile shadow.
 * The tile icon shows on desktop only (the phone frames drop it).
 * Label: EN 12.5/16 ExtraBold +0.9 caps; ML 14/16, no tracking.
 * Caption: EN 13.5/18; ML 14/18.
 */
export function StatTile({ icon, label, value, caption, href, className = "" }: StatTileProps) {
  const body = (
    <>
      <div className="flex w-full items-center gap-3">
        <TileIcon icon={icon} size={40} className="hidden desktop:flex" />
        <p className="min-w-px flex-1 text-[12.5px] leading-4 font-extrabold tracking-[0.9px] break-words text-label uppercase lang-ml:text-[14px] lang-ml:tracking-normal">
          {label}
        </p>
      </div>
      <p className="w-full text-[38px] leading-9 font-extrabold break-words text-ink">{value}</p>
      <p className="w-full text-[13.5px] leading-[18px] break-words text-muted-foreground lang-ml:text-[14px]">{caption}</p>
    </>
  );
  const tile = "drop-shadow-tile flex flex-col items-start gap-3 rounded-lg border border-line-soft bg-surface p-5";

  if (href) {
    return (
      <Link
        href={href}
        className={`${tile} text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label ${className}`}
      >
        {body}
      </Link>
    );
  }

  return <div className={`${tile} ${className}`}>{body}</div>;
}
