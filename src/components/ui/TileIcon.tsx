import Image from "next/image";

const icons = {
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
} as const;

export type TileIconName = keyof typeof icons;

type TileIconProps = {
  icon: TileIconName;
  /** Tile edge in px (Figma uses 32, 40, 44 and 56). Icon is always 20 px. */
  size: 32 | 40 | 44 | 56;
  className?: string;
};

/** Figma component "Tile icon" (35:17): icon on a cream tile. */
export function TileIcon({ icon, size, className = "" }: TileIconProps) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-sm bg-page ${className}`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <Image src={icons[icon]} alt="" width={20} height={20} unoptimized />
    </span>
  );
}
