import Link from "next/link";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Glyph } from "@/components/art/Glyph";
import type { RipeningCardProps } from "./places.types";

/** Figma "Still ripening" card (04c, 11, 12): records that are not in yet, and where to go meanwhile. */
export function RipeningCard({ lang, title, body, link, className }: RipeningCardProps) {
  return (
    <div className={cn("relative mt-8 max-w-160 border-2 border-dashed border-border bg-card px-5.5 pt-7 pb-5", className)}>
      <Glyph name="jackfruit" size={62} className="pointer-events-none absolute -top-12 left-5" />
      <span className="absolute -top-3 left-21 rounded-full bg-secondary px-2 text-xs font-bold text-emphasis">
        {t(lang, "placePage.stillRipening")}
      </span>
      {title && <h2 className="text-ripening-title">{title}</h2>}
      <p className={cn("text-body text-copy", title && "mt-2")}>{body}</p>
      <Link
        href={link.href}
        className="mt-3 inline-flex h-9 items-center rounded-full border-2 border-border px-3.5 text-chip hover:bg-accent"
      >
        {link.label}
      </Link>
    </div>
  );
}
