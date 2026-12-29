"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The grey shapes shown while something loads: each has the size of what replaces it, so the page does not jump. */

/** One grey bar or box; give it a height and a width. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block animate-pulse rounded-xs bg-muted motion-reduce:animate-none", className)} />;
}

/** Shapes with the words a screen reader hears instead of them. */
function Shapes({ label = "Loading…", className, children }: { label?: string; className?: string; children: ReactNode }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

const LINE_WIDTHS = ["w-1/2", "w-2/3", "w-2/5", "w-3/5", "w-1/3", "w-1/2"];

/** A few lines of text or list rows. */
export function LinesSkeleton({ lines = 4, label, className }: { lines?: number; label?: string; className?: string }) {
  return (
    <Shapes label={label} className={cn("flex flex-col gap-4 py-2", className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn("h-3", LINE_WIDTHS[i % LINE_WIDTHS.length])} />
      ))}
    </Shapes>
  );
}

/** A table: its heading row and its first rows. */
export function TableLoading({ label, rows = 6 }: { label?: string; rows?: number }) {
  return (
    <Shapes label={label} className="overflow-hidden rounded-md border border-border bg-card">
      <div className="flex h-control items-center justify-between gap-6 border-b border-border bg-background px-4">
        <Skeleton className="h-2.5 w-24" />
        <Skeleton className="h-2.5 w-16" />
      </div>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-12 items-center justify-between gap-6 border-b border-line px-4 last:border-b-0">
          <span className="flex-1">
            <Skeleton className={cn("h-3", LINE_WIDTHS[i % LINE_WIDTHS.length])} />
          </span>
          <Skeleton className="hidden h-3 w-28 md:block" />
          <Skeleton className="h-3 w-16" />
        </div>
      ))}
    </Shapes>
  );
}

/** A form: labels over boxes, then its button. */
export function FormSkeleton({ fields = 4, label }: { fields?: number; label?: string }) {
  return (
    <Shapes label={label} className="flex max-w-3xl flex-col gap-5">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-control w-full" />
        </div>
      ))}
      <Skeleton className="h-control w-28" />
    </Shapes>
  );
}

/** White boxes side by side, as on a person's page. */
export function PanelsSkeleton({ panels = 2, lines = 2, label }: { panels?: number; lines?: number; label?: string }) {
  return (
    <Shapes label={label} className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: panels }, (_, i) => (
        <div key={i} className="flex flex-col gap-4 rounded-md border border-border bg-card p-4">
          <Skeleton className="h-4 w-28" />
          {Array.from({ length: lines }, (_, j) => (
            <Skeleton key={j} className={cn("h-3", LINE_WIDTHS[(i + j) % LINE_WIDTHS.length])} />
          ))}
        </div>
      ))}
    </Shapes>
  );
}

/** The side menu's groups. */
export function MenuSkeleton() {
  return (
    <Shapes label="Loading record kinds…" className="flex w-full flex-col">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="flex min-h-control items-center gap-2.5 px-2.5 md:min-h-8">
          <Skeleton className="size-4" />
          <Skeleton className={cn("h-3", LINE_WIDTHS[i % LINE_WIDTHS.length])} />
        </div>
      ))}
    </Shapes>
  );
}

/** The top of a page: its trail, name and one line. */
function HeaderSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-2.5 py-1">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-6 w-52" />
      <Skeleton className="h-3 w-72 max-w-full" />
    </div>
  );
}

function TabsSkeleton() {
  return (
    <div aria-hidden className="flex h-control items-center gap-7 border-b border-border px-3">
      {["w-10", "w-16", "w-20", "w-14"].map((w) => (
        <Skeleton key={w} className={cn("h-3", w)} />
      ))}
    </div>
  );
}

/** The Dashboard's figures and boxes. */
export function DashboardSkeleton() {
  return (
    <Shapes label="Counting…" className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-y-5 rounded-md border border-border bg-card p-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-2.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-2.5 w-28" />
          </div>
        ))}
      </div>
      {[0, 1].map((i) => (
        <div key={i} className="grid gap-4 lg:grid-cols-3">
          <div className="flex h-72 flex-col gap-4 rounded-md border border-border bg-card p-4 lg:col-span-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="w-full flex-1" />
          </div>
          <div className="flex h-72 flex-col gap-6 rounded-md border border-border bg-card p-4">
            <Skeleton className="h-4 w-32" />
            {[0, 1, 2, 3, 4].map((j) => (
              <Skeleton key={j} className={cn("h-3", LINE_WIDTHS[j])} />
            ))}
          </div>
        </div>
      ))}
    </Shapes>
  );
}

/** One record, person, account or message: its top, then boxes and lines. */
export function DetailSkeleton({ header = true }: { header?: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      {header && <HeaderSkeleton />}
      <PanelsSkeleton />
      <TabsSkeleton />
      <TableLoading rows={5} />
    </div>
  );
}

function AddressSkeleton() {
  const path = usePathname();
  const address = useSearchParams();
  if (path === "/admin/record" || ["id", "user", "ref", "place"].some((key) => address.get(key))) return <DetailSkeleton />;
  if (path === "/admin/new" || path === "/admin/help" || (path === "/admin" && !address.get("kind")))
    return (
      <div className="flex flex-col gap-4">
        <HeaderSkeleton />
        {path === "/admin" ? <DashboardSkeleton /> : path === "/admin/new" ? <FormSkeleton /> : <LinesSkeleton lines={8} />}
      </div>
    );
  return <ListSkeleton />;
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <HeaderSkeleton />
      <TabsSkeleton />
      <Skeleton className="h-control w-full sm:w-72" />
      <TableLoading />
    </div>
  );
}

/** The shape of the page in the address, while the session is checked or the page's code arrives. */
export function PageSkeleton() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <AddressSkeleton />
    </Suspense>
  );
}
