import Image from "next/image";
import Link from "next/link";
import { TileIcon } from "@/components/ui/TileIcon";

type RecordCardProps = {
  /** Link to the record's page (20). Omit on 20 itself: the card is then plain, with no "View" button. */
  href?: string;
  kind: string;
  title: string;
  issuer: string;
  /** The official record ID as printed ("KWA/ALV/WO/2026/88"). None: no ID pill (never the internal short ID). */
  recordId?: string;
  /** Label of the desktop "View →" button. */
  viewLabel?: string;
};

const card =
  "drop-shadow-tile flex w-full items-start gap-4 rounded-lg border border-line-soft bg-surface p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label";

/**
 * Figma "Record card" (35:59): a link to an official source record. White card, r 24, p 16, gap 16, tile shadow;
 * 44 px doc tile; kind (11.5/16 caps; ML 14), title (Body/Strong), issuer (13/18; ML 14), record ID in Mono/ID on a
 * subtle pill. Desktop adds the Primary "View →" button (120 × 32); phone has none. The whole card is one link.
 */
export function RecordCard({ href, kind, title, issuer, recordId, viewLabel }: RecordCardProps) {
  const body = (
    <>
      <TileIcon icon="doc" size={44} />
      <span className="flex min-w-px flex-1 flex-col items-start gap-[3px] overflow-hidden">
        <span className="text-[11.5px] leading-[16px] font-extrabold tracking-[0.9px] whitespace-nowrap text-label uppercase lang-ml:text-[14px] lang-ml:tracking-normal lang-ml:normal-case">
          {kind}
        </span>
        <span className="t-strong w-full text-ink">{title}</span>
        <span className="text-[13px] leading-[18px] whitespace-nowrap text-muted-foreground lang-ml:text-[14px]">{issuer}</span>
        {/* Only an official record ID is shown (none: no pill). lang="en" sits on the pill: the global [lang="en"] font
            rule would otherwise beat font-mono */}
        {recordId && (
          <span lang="en" className="flex shrink-0 items-start overflow-hidden rounded-pill bg-subtle px-[9px] py-[3px]">
            <span className="font-mono text-[12px] leading-[16px] whitespace-nowrap text-label">
              {recordId}
            </span>
          </span>
        )}
      </span>
      {href && viewLabel && (
        <span
          aria-hidden
          className="hidden h-8 w-[120px] shrink-0 items-center justify-center gap-2 rounded-pill bg-inverse px-5 desktop:flex"
        >
          <span className="t-strong whitespace-nowrap text-on-inverse">{viewLabel}</span>
          <Image src="/assets/icons/arrow.svg" alt="" width={16} height={16} unoptimized className="shrink-0" />
        </span>
      )}
    </>
  );

  return href ? (
    <Link href={href} className={card}>
      {body}
    </Link>
  ) : (
    <div className={card}>{body}</div>
  );
}
