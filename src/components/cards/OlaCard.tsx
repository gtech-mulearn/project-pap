import Link from "next/link";
import { Badge } from "@/components/ui";
import { textLang } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { OlaCardProps } from "./cards.types";

/**
 * Figma a.srcc.ola (13e): an official record drawn as a palm-leaf manuscript, between two wooden boards and tied by
 * a cord with a bead. The boards, cord and bead are decoration. Empty slots (no type, issuer or reference) are left out.
 */
export function OlaCard({ lang, href, tag, title, issuer, reference, action, className }: OlaCardProps) {
  return (
    <Link href={href} className={cn("group relative flex h-full flex-col pb-4", className)}>
      <span aria-hidden="true" className="relative z-10">
        <OlaBoard />
      </span>
      <span className="-my-1 mx-1 flex flex-1 flex-col items-start gap-2 wrap-anywhere border-2 border-border bg-ola-card py-6 pr-4 pl-11 group-hover:bg-ola-leaf">
        {tag && <Badge variant="ola" className="max-w-full whitespace-normal">{tag}</Badge>}
        <span lang={textLang(title, lang)} className="text-row-title leading-relaxed">{title}</span>
        {issuer && <span className="text-row-meta text-copy">{issuer}</span>}
        {reference && (
          <span className="-ml-8 mt-1 inline-flex items-center gap-2.5 rounded-full border-2 border-border bg-ola-leaf py-1 pr-4 pl-2.5 font-mono text-row-meta font-bold text-ola-ink shadow-ola-leaf">
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-foreground" />
            {reference}
          </span>
        )}
        <span className="mt-1 text-row-title text-ola-ink">{action}</span>
      </span>
      <span aria-hidden="true" className="relative z-10">
        <OlaBoard />
      </span>
      <span aria-hidden="true" className="absolute top-2 bottom-2 left-5.5 z-20 border-l-2 border-dashed border-ola-cord" />
      <span aria-hidden="true" className="absolute bottom-0 left-4 z-20 size-3.5 rounded-full border-2 border-border bg-ola-bead" />
    </Link>
  );
}

/** One wooden board with its two pegs. */
export function OlaBoard() {
  return (
    <span className="relative block h-4 rounded-bar border-2 border-border bg-ola-board">
      <span className="absolute top-1/2 left-4.5 size-1.5 -translate-y-1/2 rounded-full bg-foreground" />
      <span className="absolute top-1/2 right-4.5 size-1.5 -translate-y-1/2 rounded-full bg-foreground" />
    </span>
  );
}
