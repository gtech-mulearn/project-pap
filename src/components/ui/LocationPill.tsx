import Link from "next/link";
import { site } from "@/data/site";
import type { Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { TileIcon } from "@/components/ui/TileIcon";

/** Figma "go:03" location pill ("Ernakulam ▾"): opens 03 Browse by place. Used on Home and in the page header. */
export function LocationPill({ lang }: { lang: Lang }) {
  return (
    <Link
      href={routes.browse()}
      className="flex shrink-0 items-center gap-2 overflow-hidden rounded-pill border border-border bg-surface py-2 pr-4 pl-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
    >
      <TileIcon icon="pin" size={32} />
      <span className="t-strong whitespace-nowrap text-ink">{site.location[lang]}</span>
      {/* Figma box is 6 px; next/font's Latin subset lacks U+25BE, so the glyph comes from a system fallback */}
      <span aria-hidden className="font-latin t-strong flex w-[6px] justify-center whitespace-nowrap text-muted-foreground">
        ▾
      </span>
    </Link>
  );
}
