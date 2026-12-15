import Image from "next/image";

/**
 * Figma "Icon/chev" (33:65). The exported asset points down; Figma rotates each
 * instance: −90° for list-row arrows (›) and 90° for the phone back button (‹).
 */
export function ChevIcon({ direction }: { direction: "right" | "left" }) {
  return (
    <Image
      src="/assets/icons/chev.svg"
      alt=""
      width={24}
      height={24}
      unoptimized
      aria-hidden
      className={`size-6 shrink-0 ${direction === "right" ? "-rotate-90" : "rotate-90"}`}
    />
  );
}
