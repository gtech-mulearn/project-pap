import Link from "next/link";

type TabLink = {
  label: string;
  href: string;
  /** The tab whose content is shown (marked aria-current). */
  current?: boolean;
};

/**
 * Figma "v5/Tab" (145:42 / 145:44) row, where each tab is a link and the address holds the selected tab
 * (22 Niyamasabha questions: ?status=answered | awaiting). Same look as `Tabs`: tabs px 16 / py 12, gap 8;
 * selected = Body/Strong ink with a 3 px ink bottom border, others muted.
 * Use `Tabs` (client, in-place switching, no address change) when the selection need not be linkable.
 */
export function TabLinks({ label, tabs }: { label: string; tabs: TabLink[] }) {
  return (
    <nav aria-label={label} className="flex w-full flex-wrap content-start items-start gap-2">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.current ? "page" : undefined}
          className={`flex shrink-0 flex-col items-start px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label ${
            t.current ? "border-b-3 border-ink" : ""
          }`}
        >
          <span className={`t-strong whitespace-nowrap ${t.current ? "text-ink" : "text-muted-foreground"}`}>{t.label}</span>
        </Link>
      ))}
    </nav>
  );
}
