import type { MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The one table of the staff console. Give it plain `<thead>`, `<tbody>` and `<tfoot>` markup: the frame, heading row,
 * spacing, row lines, hover and tick boxes are set here only, so every table looks the same. `footer` holds the pager.
 * A ticked or chosen row carries `data-selected`; a cell left out on a phone carries `WIDE`.
 */
export function DataTable({ children, footer, busy, className }: { children: ReactNode; footer?: ReactNode; busy?: boolean; className?: string }) {
  return (
    <div className={cn("w-full min-w-0 overflow-hidden rounded-md border border-border bg-card transition-opacity", busy && "opacity-60")}>
      <div className={cn("relative overflow-x-auto", className)}>
        <table
          className={cn(
            "w-full border-collapse text-left text-note",
            "[&_:is(th,td)]:px-3 [&_:is(th,td)]:py-2 [&_:is(th,td):first-child]:pl-4 [&_:is(th,td):last-child]:pr-4",
            "[&>thead]:border-b [&>thead]:border-border [&>thead]:bg-background [&>thead]:text-row-meta [&>thead]:text-muted-foreground [&>thead_th]:font-bold [&>thead_th]:whitespace-nowrap",
            "[&>tbody_th]:font-normal [&>tbody>tr]:border-t [&>tbody>tr]:border-line [&>tbody>tr:first-child]:border-t-0 [&>tbody>tr]:transition-colors [&>tbody>tr:hover]:bg-accent",
            "[&>tbody>tr[data-selected=true]]:bg-secondary",
            "[&>tfoot]:border-t [&>tfoot]:border-border [&>tfoot]:text-row-meta",
            "[&_:is(th,td):has(>input)]:w-10 [&_:is(th,td)>input]:block [&_input[type=checkbox]]:size-4 [&_input[type=checkbox]]:shrink-0 [&_input[type=checkbox]]:cursor-pointer [&_input[type=checkbox]]:accent-foreground",
          )}
        >
          {children}
        </table>
      </div>
      {footer && <div className="flex flex-col gap-2 border-t border-border px-4 py-2 empty:hidden">{footer}</div>}
    </div>
  );
}

/** A column shown from tablet width up. */
export const WIDE = "hidden md:table-cell";

/** A column shown only on a full-width screen: a tablet has no room for it beside the menu. */
export const WIDEST = "hidden lg:table-cell";

/** Opens a row's record on a click anywhere but its own links and controls; the name link stays the keyboard way in. */
export const rowClick = (open: () => void) => (e: MouseEvent<HTMLTableRowElement>) => {
  if (!(e.target as HTMLElement).closest("a, button, input, label, summary")) open();
};
