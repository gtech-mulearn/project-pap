import Image from "next/image";
import type { TileIconName } from "@/data/icons.types";
import { cn } from "@/lib/utils";

const icons: Record<TileIconName, string> = {
  landmark: "/assets/icons/landmark.svg",
  pin: "/assets/icons/pin.svg",
  building: "/assets/icons/building.svg",
  user: "/assets/icons/user.svg",
  works: "/assets/icons/works.svg",
  rupee: "/assets/icons/rupee.svg",
  ballot: "/assets/icons/ballot.svg",
  check: "/assets/icons/check.svg",
  clock: "/assets/icons/clock.svg",
  scale: "/assets/icons/scale.svg",
  doc: "/assets/icons/doc.svg",
};

type TileIconProps = {
  icon: TileIconName;
  /** Tile edge in px (Figma uses 32, 40, 44 and 56). Icon is always 20 px. */
  size: 32 | 40 | 44 | 56;
  className?: string;
};

/** Figma component "Tile icon" (35:17): icon on a tile; the caller gives the tile its colour. */
export function TileIcon({ icon, size, className }: TileIconProps) {
  return (
    <span
      className={cn("flex shrink-0 items-center justify-center rounded-sm", className)}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <Image src={icons[icon]} alt="" width={20} height={20} unoptimized />
    </span>
  );
}
