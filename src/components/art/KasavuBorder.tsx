import { cn } from "@/lib/utils";
import type { KasavuBorderProps } from "./art.types";

/** Figma V6/Kasavu border (558:8124): the 14px gold-and-ink band under the header and over the footer. */
export function KasavuBorder({ className }: KasavuBorderProps) {
  return <div aria-hidden="true" className={cn("h-3.5 w-full bg-kasavu", className)} />;
}
