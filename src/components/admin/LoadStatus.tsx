"use client";

import { Loader2Icon } from "lucide-react";
import { progressCount, type LiveRun } from "./liveData";

/** The status bar of a load or an import: what is happening now, how far it is, and which rows. */
export function LoadStatus({ run }: { run: LiveRun }) {
  const importing = run.state === "importing";
  const p = run.progress ?? { stage: "", label: importing ? "Starting the import" : "Starting", percent: 0, done: null, total: null, tab: null };
  const title = importing ? "Importing into the database" : "Loading data from the spreadsheet";
  const count = progressCount(p);
  return (
    <section aria-label="Data loading status" className="flex flex-col gap-2 rounded-md border border-border bg-card p-4 text-note">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="flex items-center gap-2 text-panel-title">
          <Loader2Icon aria-hidden className="size-4 animate-spin motion-reduce:hidden" />
          {title}
        </h2>
        <span className="font-bold tabular-nums">{p.percent}%</span>
      </div>
      <div role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.percent} aria-valuetext={`${p.percent}%: ${p.label}`} className="h-2 overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full bg-foreground transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${p.percent}%` }} />
      </div>
      <div className="flex flex-wrap justify-between gap-x-4 text-muted-foreground">
        {/* Only the stage is announced: the row count changes every second. */}
        <p role="status">{p.label}…</p>
        {count && <p className="tabular-nums">{count}</p>}
      </div>
      <p className="text-row-meta text-muted-foreground">
        Started by {run.started_by.name}. You can leave this page: the work goes on, and this bar is here when you come back.
        {importing ? " Everything is saved together at the end, or nothing is." : " Nothing is saved to the database at this step."}
      </p>
    </section>
  );
}
