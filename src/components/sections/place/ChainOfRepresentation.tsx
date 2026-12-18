import Link from "next/link";
import type { CSSProperties } from "react";
import { partyStyle, type PartyRef } from "@/data/parties";
import { AvatarPhoto } from "@/components/ui/AvatarPhoto";

export type ChainItem = {
  /** Avatar text: initials of the office ("MP", "ML") or a count ("6"). */
  avatar: string;
  /** Portrait URL of the person (API `person.photo`); covers the avatar text when it loads. */
  photo?: string | null;
  /** Party ring colour; omitted for the local-bodies count (cream ring on track). */
  party?: PartyRef;
  label: string;
  name: string;
  /** Page link or same-page anchor. The "You are here" item links to its person's page too, when it has one. */
  href?: string;
  /**
   * "You are here" (dark pill). Defaults to true when there is no `href`. Set false for a plain, non-link pill:
   * 06's wards pill, whose Figma link points at the same screen, which has no Wards block to jump to.
   */
  current?: boolean;
};

type ChainOfRepresentationProps = {
  label: string;
  items: ChainItem[];
  /**
   * Width from which the chain is one row; below it, the tree. "xl" (1280 px) for 04's three pills;
   * "wide" (1440 px) for four pills, which need 1298 px (EN) / 1429 px (ML) on one row (05).
   */
  rowFrom?: "xl" | "wide";
};

/** Row-mode classes per breakpoint (spelled out so Tailwind can see them). */
const rowClasses = {
  xl: {
    box: "xl:flex-row xl:items-center xl:gap-2",
    label: "xl:w-[120px] xl:whitespace-normal xl:lang-ml:pr-10 xl:lang-ml:[overflow-wrap:anywhere]",
    item: "xl:gap-2 xl:pl-0",
    line: "xl:block",
    branch: "xl:hidden",
  },
  wide: {
    box: "min-[1440px]:flex-row min-[1440px]:items-center min-[1440px]:gap-2",
    label:
      "min-[1440px]:w-[120px] min-[1440px]:whitespace-normal min-[1440px]:lang-ml:pr-10 min-[1440px]:lang-ml:[overflow-wrap:anywhere]",
    item: "min-[1440px]:gap-2 min-[1440px]:pl-0",
    line: "min-[1440px]:block",
    branch: "min-[1440px]:hidden",
  },
} as const;

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label";

/**
 * Figma "Chain of representation" (04), under the top bar.
 * From `rowFrom` (default 1280 px; Desktop frame): one row (px 160, py 12, gap 8) — label (120 px), pills joined by 18 × 2 link lines.
 * Below it: a tree (Phone frame: px 16, py 12, gap 6) — each pill after the first is led by "└", indented 18 px
 * per level. 1024–1279 has no frame and the single row does not fit there (EN needs 1043 px, ML 1186 px), so it
 * uses the tree too, inside the desktop content margins.
 */
export function ChainOfRepresentation({ label, items, rowFrom = "xl" }: ChainOfRepresentationProps) {
  const row = rowClasses[rowFrom];
  return (
    <nav aria-label={label} className="w-full border-b border-border bg-surface">
      <div className={`mx-auto flex w-full max-w-[1440px] flex-col items-start gap-1.5 overflow-hidden px-4 py-3 desktop:px-40 ${row.box}`}>
        {/* ML row label: Figma breaks "ചുമതലയുള്ളവർ" (wider than the 120 px box) inside the word, giving 3 lines
            "ഇവിടെ / ചുമതലയു / ള്ളവർ". The browser draws Malayalam narrower than Figma, so the text gets an 80 px
            measure inside the same 120 px box (Chrome widths: "ചുമതലയു" 77 px, "ചുമതലയുള്" 88 px) and may break within the word. */}
        <p className={`shrink-0 text-[11px] leading-[16px] font-extrabold tracking-[0.9px] whitespace-nowrap text-muted-foreground uppercase lang-ml:text-[14px] lang-ml:tracking-normal lang-ml:normal-case ${row.label}`}>
          {label}
        </p>
        {items.map((item, i) => (
          <div
            key={i}
            className={`flex shrink-0 items-center gap-1 pl-(--indent) ${row.item}`}
            style={{ "--indent": `${18 * Math.max(0, i - 1)}px` } as CSSProperties}
          >
            {i > 0 && <span aria-hidden className={`hidden h-0.5 w-[18px] shrink-0 bg-muted-foreground opacity-50 ${row.line}`} />}
            {i > 0 && (
              // "└" is outside the Anek subset; fix its box at Figma's 14 px so the fallback glyph can't shift the pill
              <span aria-hidden className={`font-latin w-3.5 shrink-0 text-[16px] leading-[24px] whitespace-nowrap text-muted-foreground ${row.branch}`}>
                └
              </span>
            )}
            <ChainPill item={item} />
          </div>
        ))}
      </div>
    </nav>
  );
}

function ChainPill({ item }: { item: ChainItem }) {
  const current = item.current ?? !item.href;
  const body = (
    <>
      <span
        aria-hidden
        className={`font-latin relative flex size-[30px] shrink-0 items-center justify-center overflow-hidden rounded-[15px] border-[2.5px] text-[11px] leading-[20px] font-bold whitespace-nowrap ${
          item.party ? "bg-inverse text-on-inverse" : "border-border bg-track text-ink"
        }`}
        style={item.party ? { borderColor: partyStyle(item.party).colour } : undefined}
      >
        {item.avatar}
        {item.photo && <AvatarPhoto src={item.photo} />}
      </span>
      <span className="flex shrink-0 flex-col items-start overflow-hidden text-left whitespace-nowrap">
        <span
          className={`text-[10px] leading-[16px] font-extrabold tracking-[0.9px] uppercase lang-ml:text-[14px] lang-ml:tracking-normal lang-ml:normal-case ${
            current ? "text-on-inverse" : "text-label"
          }`}
        >
          {item.label}
        </span>
        <span className={`text-[13px] leading-[20px] font-bold lang-ml:text-[14px] ${current ? "text-on-inverse" : "text-ink"}`}>
          {item.name}
        </span>
      </span>
    </>
  );
  const pill = `flex shrink-0 items-center gap-2 overflow-hidden rounded-pill border border-border py-[5px] pr-3.5 pl-[5px] ${
    current ? "bg-inverse" : "bg-page"
  }`;

  if (current && item.href && !item.href.startsWith("#")) {
    return (
      <Link href={item.href} aria-current="page" className={`${pill} ${focus}`}>
        {body}
      </Link>
    );
  }
  if (current) {
    return (
      <span aria-current="page" className={pill}>
        {body}
      </span>
    );
  }
  if (!item.href) {
    return <span className={pill}>{body}</span>;
  }
  if (item.href.startsWith("#")) {
    return (
      <a href={item.href} className={`${pill} ${focus}`}>
        {body}
      </a>
    );
  }
  return (
    <Link href={item.href} className={`${pill} ${focus}`}>
      {body}
    </Link>
  );
}
