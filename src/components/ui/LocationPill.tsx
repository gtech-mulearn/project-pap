import Link from "next/link";
import { site } from "@/data/site";
import type { Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { Button } from "@/components/ui/button.v5";
import { TileIcon } from "@/components/ui/TileIcon";

/**
 * Figma "go:03" location pill ("Ernakulam ▾"): opens 03 Browse by place. Used on Home and in the page header.
 * The white pill is Button variant "pill" (shared with the election filter); pl 10 for the tile icon.
 */
export function LocationPill({ lang }: { lang: Lang }) {
  return (
    <Button asChild variant="pill" size="pill" className="pl-2.5">
      <Link href={routes.browse()}>
        <TileIcon icon="pin" size={32} />
        <span className="whitespace-nowrap">{site.location[lang]}</span>
        {/* Figma box is 6 px; next/font's Latin subset lacks U+25BE, so the glyph comes from a system fallback */}
        <span aria-hidden className="font-latin t-strong flex w-[6px] justify-center whitespace-nowrap text-muted-foreground">
          ▾
        </span>
      </Link>
    </Button>
  );
}
