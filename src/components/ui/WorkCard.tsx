import Image from "next/image";
import Link from "next/link";
import { StatusBadge, type BadgeStatus } from "@/components/ui/StatusBadge";

type WorkCardProps = {
  href: string;
  photo: string;
  status: BadgeStatus;
  statusLabel: string;
  title: string;
  caption: string;
};

/**
 * Figma "Work card" (15 "The project behind it"): cream-bordered card, r 16, no shadow. Photo 132 px (phone 120)
 * with the Status badge 10 px from its top-right corner; body p 16, gap 8 — title (Body/Strong), caption (Caption).
 */
export function WorkCard({ href, photo, status, statusLabel, title, caption }: WorkCardProps) {
  return (
    <Link
      href={href}
      className="flex w-full flex-col items-start overflow-hidden rounded-md border border-border bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
    >
      <span className="relative flex h-[120px] w-full items-start justify-end overflow-hidden pt-2.5 pr-2.5 desktop:h-[132px]">
        {/* unoptimized: the Figma export is only 720 px wide, and the Next image optimiser hung (90 s timeout) when
            asked for WebP/AVIF wider than the source. The 124 KB JPEG is served as is. */}
        <Image src={photo} alt="" fill unoptimized className="pointer-events-none object-cover" />
        <span className="relative">
          <StatusBadge status={status} label={statusLabel} />
        </span>
      </span>
      <span className="flex w-full flex-col items-start gap-2 p-4 text-left">
        <span className="t-strong w-full text-ink">{title}</span>
        <span className="t-caption w-full text-muted-foreground">{caption}</span>
      </span>
    </Link>
  );
}
