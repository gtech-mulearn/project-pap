import Link from "next/link";
import { useId } from "react";
import { Card } from "@/components/ui";
import { cn } from "@/lib/utils";
import { Glyph } from "@/components/art/Glyph";
import type { PlaceSectionProps } from "./cards.types";

/**
 * A block of a place page: a heading, an optional "more" link on the right and its content.
 * "panel" is the white div.panel (as on the district page); "plain" sits on the page (Figma 06-09 sections).
 */
export function PlaceSection({ title, id, more, glyph, tone = "plain", children, className }: PlaceSectionProps) {
  const headingId = useId();
  const panel = tone === "panel";

  const content = (
    <>
      {glyph && (
        <Glyph
          name={glyph.name}
          size={glyph.size}
          className="pointer-events-none absolute right-3 -translate-y-[85%] max-desk:hidden"
        />
      )}
      <div className="flex items-baseline justify-between gap-4">
        <h2 id={headingId} className={panel ? "text-panel-title" : "text-section-title"}>
          {title}
        </h2>
        {more && (
          <Link href={more.href} className="shrink-0 text-compact font-bold text-emphasis hover:underline">
            {more.label}
          </Link>
        )}
      </div>
      {children}
    </>
  );

  if (panel) {
    return (
      <Card tone="line" role="region" id={id} aria-labelledby={headingId} className={cn("relative min-w-0 scroll-mt-24 gap-4.25 p-4.75 pt-5", className)}>
        {content}
      </Card>
    );
  }
  return (
    <section id={id} aria-labelledby={headingId} className={cn("relative flex min-w-0 scroll-mt-24 flex-col gap-4", className)}>
      {content}
    </section>
  );
}
