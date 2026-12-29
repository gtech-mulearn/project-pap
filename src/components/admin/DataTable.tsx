import type { MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The one table of the staff console. Give it plain `<thead>`, `<tbody>` and `<tfoot>` markup: the frame, heading row,
 * spacing, row lines, hover and tick boxes are set here only, so every table looks the same. `footer` holds the pager.
 * A ticked or chosen row carries `data-selected`; a cell left out on a phone carries `WIDE`.
 */
export function DataTable({ children, footer, busy, className }: { children: ReactNode; footer?: ReactNode; busy?: boolean; className?: string }) {
  return (
    <div className={cn("w-full min-w-0 overflow-hidden rounded-md border-2 border-border bg-card transition-opacity", busy && "opacity-60")}>
      <div className={cn("relative overflow-x-auto", className)}>
        <table
          className={cn(
            "w-full border-collapse text-left text-note",
            "[&_:is(th,td)]:px-3 [&_:is(th,td)]:py-3 [&_:is(th,td):first-child]:pl-5 [&_:is(th,td):last-child]:pr-5",
            "[&>thead]:bg-secondary [&>thead]:text-row-meta [&>thead_th]:py-2.5 [&>thead_th]:font-bold [&>thead_th]:whitespace-nowrap",
            "[&>tbody_th]:font-normal [&>tbody>tr]:border-t-2 [&>tbody>tr]:border-line [&>tbody>tr:first-child]:border-t-0 [&>tbody>tr:hover]:bg-background",
            "[&>tbody>tr[data-selected=true]]:bg-secondary/50",
            "[&>tfoot]:border-t-2 [&>tfoot]:border-border [&>tfoot]:text-row-meta",
            "[&_:is(th,td):has(>input)]:w-12 [&_:is(th,td)>input]:block [&_input[type=checkbox]]:size-5 [&_input[type=checkbox]]:shrink-0 [&_input[type=checkbox]]:cursor-pointer [&_input[type=checkbox]]:accent-foreground",
          )}
        >
          {children}
        </table>
      </div>
      {footer && <div className="flex flex-col gap-2 border-t-2 border-border px-5 py-3 empty:hidden">{footer}</div>}
    </div>
  );
}

/** A column shown from tablet width up. */
export const WIDE = "hidden md:table-cell";

/** Opens a row's record on a click anywhere but its own links and controls; the name link stays the keyboard way in. */
export const rowClick = (open: () => void) => (e: MouseEvent<HTMLTableRowElement>) => {
  if (!(e.target as HTMLElement).closest("a, button, input, label, summary")) open();
};
