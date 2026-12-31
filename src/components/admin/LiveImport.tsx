"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DownloadIcon, ExternalLinkIcon, RefreshCwIcon, SheetIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { StaffError, canAdmin, staff } from "@/lib/staff/client";
import { cn } from "@/lib/utils";
import { useMe } from "./AdminShell";
import { Button } from "./Button";
import { DataTable, WIDE } from "./DataTable";
import { PageHeader, Panel } from "./kit";
import { isWorking, stepOf, type ApprovedRun, type LiveRun, type LiveSheet, type PastImport } from "./liveData";
import { LiveRecords, Problems } from "./LiveRecords";
import { LoadStatus } from "./LoadStatus";
import { Badge, Empty, ErrorNote, Pager, Popup } from "./parts";
import { PanelsSkeleton, TableLoading } from "./Skeleton";

const POLL_MS = 1000;
const HISTORY_PAGE = 10;
const STEPS = ["Load data", "Review and approve", "Confirm the import", "Done"];
const num = (n: number) => n.toLocaleString("en-IN");
const records = (n: number) => `${num(n)} ${n === 1 ? "record" : "records"}`;
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "–");

/**
 * Data from a connected live spreadsheet: load (nothing saved), review and approve, confirm, done. The server does the
 * work in the background; this page follows it, and picks it up again after a refresh.
 */
export function LiveImport() {
  const admin = canAdmin(useMe());
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Live data import" description="Bring the latest data from our spreadsheets into the database. You see every change first; nothing is saved until you confirm twice." />
      {admin ? <Workspace /> : <Empty icon={SheetIcon} title="Only an admin can import live data" hint="Ask an admin, or use Import on a section’s own page to add records from a file." />}
    </div>
  );
}

function Workspace() {
  const queryClient = useQueryClient();
  const sheets = useQuery({ queryKey: ["staff", "live-sheets"], queryFn: () => staff<{ sheets: LiveSheet[]; current: LiveRun | null }>("live-sheets") });
  /** The run started here; else the one the server says is going on or waiting. */
  const [chosen, setChosen] = useState<string | null>(null);
  const id = chosen ?? sheets.data?.current?.id;
  const followed = useQuery({
    queryKey: ["staff", "live-run", id],
    queryFn: () => staff<LiveRun>(`live-imports/${id}`),
    enabled: !!id,
    initialData: () => (sheets.data?.current?.id === id ? sheets.data?.current : undefined),
    // A failed read does not stop the status bar: it asks again.
    refetchInterval: (q) => (isWorking(q.state.data) ? POLL_MS : false),
  });
  const run = followed.data;
  const [approved, setApproved] = useState<ApprovedRun | null>(null);
  const keep = (next: LiveRun) => {
    setChosen(next.id);
    queryClient.setQueryData(["staff", "live-run", next.id], next);
  };

  const load = useMutation({
    mutationFn: (code: string) => staff<LiveRun>(`live-sheets/${encodeURIComponent(code)}/load`, { method: "POST" }),
    onSuccess: keep,
    // Someone else's load is running: follow it.
    onError: (e) => e instanceof StaffError && e.code === "busy" && typeof e.details?.id === "string" && setChosen(e.details.id),
  });
  const approve = useMutation({
    mutationFn: (r: LiveRun) => staff<ApprovedRun>(`live-imports/${r.id}/approve`, { method: "POST", body: { digest: r.digest } }),
    onSuccess: setApproved,
  });
  const confirm = useMutation({
    mutationFn: (a: ApprovedRun) => staff<LiveRun>(`live-imports/${a.id}/import`, { method: "POST", body: { confirm_token: a.confirm_token } }),
    onSuccess: (next) => {
      setApproved(null);
      keep(next);
    },
  });

  const state = run?.state;
  // Every list and count of the console may have changed.
  useEffect(() => {
    if (state === "imported") void queryClient.invalidateQueries({ queryKey: ["staff"], predicate: (q) => q.queryKey[1] !== "live-run" });
  }, [state, queryClient]);

  if (sheets.isPending) return <PanelsSkeleton panels={2} label="Loading the connected spreadsheets…" />;
  if (!sheets.data) return <ErrorNote error={sheets.error} onRetry={sheets.refetch} />;

  const working = isWorking(run) || load.isPending;
  const step = stepOf(run, !!approved);
  const reviewing = run && (state === "ready" || state === "approved");
  return (
    <>
      <Steps at={step} />
      <Panel title="Connected spreadsheets" note="Load data reads the latest version of the spreadsheet and compares it with the database. It saves nothing.">
        {sheets.data.sheets.length === 0 && <p>No spreadsheet is connected yet. The server’s administrator connects one in its settings (PAP_LIVE_SHEETS).</p>}
        <ul className="flex flex-col gap-2">
          {sheets.data.sheets.map((s) => (
            <li key={s.code} className="flex flex-wrap items-center justify-between gap-2">
              <span className="min-w-0">
                <strong>{s.name}</strong>
                <a className="flex w-fit items-center gap-1 text-row-meta underline" href={s.url} target="_blank" rel="noreferrer">
                  Open the spreadsheet
                  <ExternalLinkIcon aria-hidden className="size-3" />
                </a>
              </span>
              <Button type="button" variant={reviewing ? "outline" : "default"} disabled={working} onClick={() => (setApproved(null), load.mutate(s.code))}>
                <RefreshCwIcon aria-hidden className="size-4" />
                {working ? "Working…" : reviewing ? "Load again" : "Load data"}
              </Button>
            </li>
          ))}
        </ul>
        <ErrorNote error={load.error} />
      </Panel>

      {/* While the work goes on, a lost answer is asked for again; only say so when there is nothing to show. */}
      {!run && <ErrorNote error={followed.error} onRetry={followed.refetch} />}
      {run && isWorking(run) && <LoadStatus run={run} />}
      {run && isWorking(run) && followed.isError && (
        <p role="status" className="text-note text-muted-foreground">
          The connection dropped. The work goes on; trying to reach the server again.
        </p>
      )}
      {run && (state === "refused" || state === "failed") && <Stopped run={run} />}
      {run && state === "imported" && <Finished run={run} />}
      {run && reviewing && (
        <Review run={run} busy={approve.isPending} onApprove={() => approve.mutate(run)}>
          <ErrorNote error={approve.error} />
        </Review>
      )}
      {approved && <Confirm run={approved} busy={confirm.isPending} error={confirm.error} onClose={() => (setApproved(null), confirm.reset())} onConfirm={() => confirm.mutate(approved)} />}
      <History />
    </>
  );
}

function Steps({ at }: { at: number }) {
  return (
    <ol aria-label="Steps of an import" className="grid grid-cols-2 gap-2 md:grid-cols-4">
      {STEPS.map((name, i) => (
        <li key={name} aria-current={i === at ? "step" : undefined} className={cn("border-t-4 pt-1.5 text-note", i <= at ? "border-foreground" : "border-border text-muted-foreground", i === at && "font-bold")}>
          {i + 1}. {name}
        </li>
      ))}
    </ol>
  );
}

function Figures({ items }: { items: { label: string; value: number; note?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {items.map((f) => (
        <div key={f.label} className="rounded-sm border border-border p-3">
          <dt className="text-row-meta text-muted-foreground">{f.label}</dt>
          <dd className="text-page-title tabular-nums">{num(f.value)}</dd>
          {f.note && <dd className="text-row-meta text-muted-foreground">{f.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** The first confirmation: the summary, every record, and what is left out. */
function Review({ run, busy, onApprove, children }: { run: LiveRun; busy: boolean; onApprove: () => void; children: ReactNode }) {
  const s = run.summary;
  const [read, setRead] = useState(false);
  if (!s) return null;
  const tabs = run.report?.tabs ?? [];
  return (
    <>
      <Panel title="What this import would do" note={`Data fetched ${when(run.fetched_at)} by ${run.started_by.name}. Nothing is saved yet.`}>
        <Figures
          items={[
            { label: "Records fetched", value: s.fetched },
            { label: "Passed the checks", value: s.valid, note: `${num(s.unchanged)} of them unchanged` },
            { label: "Ready to import", value: s.to_import, note: `${num(s.new)} new, ${num(s.updated)} updated` },
            { label: "Rejected", value: s.rejected, note: "Left out, with the reason" },
          ]}
        />
        <Problems items={run.report?.notices ?? []} />
        <details>
          <summary className="cursor-pointer font-bold">Counts for each tab of the spreadsheet</summary>
          <TabTable tabs={tabs} />
        </details>
      </Panel>
      <LiveRecords key={run.id} run={run} />
      <Panel title="First confirmation: review and approve">
        {run.can_approve ? (
          <>
            <p>
              Approving covers all {records(s.to_import)} marked New or Updated.
              {s.rejected > 0 && ` The ${records(s.rejected)} marked Invalid ${s.rejected === 1 ? "is" : "are"} left out.`} You confirm once more before anything is saved.
            </p>
            <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-foreground" checked={read} onChange={(e) => setRead(e.target.checked)} />
              I have reviewed the changes, the duplicates and the records left out.
            </label>
            {children}
            <div>
              <Button type="button" disabled={!read || busy} onClick={onApprove}>
                {busy ? "Approving…" : "Approve and continue"}
              </Button>
            </div>
          </>
        ) : (
          <p>{s.rejected > 0 ? "There is nothing to import: every valid record is already in the database. Fix the invalid rows in the spreadsheet, then load again." : "There is nothing to import: the database already holds everything in this spreadsheet."}</p>
        )}
      </Panel>
    </>
  );
}

function TabTable({ tabs }: { tabs: { tab: string; new: number; updated: number; rejected: number; unchanged?: number }[] }) {
  const cell = "text-right tabular-nums";
  const all = tabs.some((t) => t.unchanged !== undefined);
  return (
    <DataTable className="max-h-80 overflow-y-auto">
      <caption className="sr-only">Records of each tab</caption>
      <thead>
        <tr>
          <th scope="col">Tab</th>
          <th scope="col" className="text-right">Add</th>
          <th scope="col" className="text-right">Update</th>
          {all && <th scope="col" className="text-right">Unchanged</th>}
          <th scope="col" className="text-right">Left out</th>
        </tr>
      </thead>
      <tbody>
        {tabs.map((t) => (
          <tr key={t.tab}>
            <th scope="row">{t.tab}</th>
            <td className={cell}>{num(t.new)}</td>
            <td className={cell}>{num(t.updated)}</td>
            {all && <td className={cell}>{num(t.unchanged ?? 0)}</td>}
            <td className={cell}>{num(t.rejected)}</td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}

/** The second confirmation: the final counts, then the only button that saves. */
function Confirm({ run, busy, error, onClose, onConfirm }: { run: ApprovedRun; busy: boolean; error: unknown; onClose: () => void; onConfirm: () => void }) {
  const [sure, setSure] = useState(false);
  const f = run.final;
  return (
    <Popup title="Final confirmation" description={`Import from ${run.sheet.name} into the database.`} busy={busy} form onClose={onClose}>
      <Figures
        items={[
          { label: "Will be added", value: f.to_insert },
          { label: "Will be updated", value: f.to_update },
          { label: "Total affected", value: f.total_affected },
          { label: "Left out", value: f.left_out },
        ]}
      />
      <TabTable tabs={f.tabs} />
      <ul className="list-disc pl-5 text-note">
        <li>The data is checked again first. If the database changed since your review, nothing is saved and you load again.</li>
        <li>Everything is saved together, or nothing is. Nothing is deleted.</li>
        <li>New values show a ? until a checker verifies them, unless the spreadsheet marks them as verified.</li>
        <li>The import is kept in the history under your name.</li>
      </ul>
      <label className="flex items-start gap-2 text-note">
        <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-foreground" checked={sure} onChange={(e) => setSure(e.target.checked)} />
        Yes, change {records(f.total_affected)} in the database.
      </label>
      <ErrorNote error={error} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
          Go back
        </Button>
        <Button type="button" disabled={!sure || busy} onClick={onConfirm}>
          {busy ? "Starting…" : `Import ${records(f.total_affected)}`}
        </Button>
      </div>
    </Popup>
  );
}

const ReportLink = ({ id, size }: { id: string; size?: "sm" }) => (
  <Button asChild variant="outline" size={size}>
    {/* The staff proxy passes the file straight through, so a plain link downloads it. */}
    <a href={`/api/staff/live-imports/${id}/report`} download>
      <DownloadIcon aria-hidden className="size-4" />
      Report
    </a>
  </Button>
);

function Finished({ run }: { run: LiveRun }) {
  const s = run.summary;
  return (
    <Panel title="Import finished" aside={<ReportLink id={run.id} />}>
      <p role="status">
        <Badge tone="ok">Saved</Badge> {s && `${records(s.new)} added and ${num(s.updated)} updated from ${run.sheet.name}.`} {s && s.rejected > 0 && `${records(s.rejected)} left out; the report says why.`}
      </p>
    </Panel>
  );
}

function Stopped({ run }: { run: LiveRun }) {
  return (
    <Panel title={run.state === "refused" ? "This spreadsheet cannot be imported yet" : "The work stopped"}>
      <p role="alert">
        <Badge tone="bad">Nothing was saved</Badge> {run.problem}
      </p>
      <Problems items={run.report?.notices ?? []} />
    </Panel>
  );
}

/** Every confirmed import, newest first: who, when, from where and what came of it. */
function History() {
  const [page, setPage] = useState(1);
  const past = useQuery({ queryKey: ["staff", "live-history", page], queryFn: () => staff<{ imports: PastImport[]; total: number }>(`live-imports?page=${page}&page_size=${HISTORY_PAGE}`) });
  return (
    <section aria-labelledby="live-history" className="flex min-w-0 flex-col gap-3">
      <h2 id="live-history" className="text-panel-title">
        Past imports
      </h2>
      <ErrorNote error={past.error} onRetry={past.refetch} />
      {past.isPending && <TableLoading rows={3} label="Loading the past imports…" />}
      {past.data?.total === 0 && <Empty title="No imports yet" />}
      {!!past.data?.total && (
        <DataTable footer={<Pager page={page} size={HISTORY_PAGE} shown={past.data.imports.length} total={past.data.total} noun="imports" onPage={setPage} />}>
          <thead>
            <tr>
              <th scope="col">When</th>
              <th scope="col">Result</th>
              <th scope="col" className={WIDE}>
                Spreadsheet
              </th>
              <th scope="col">
                <span className="sr-only">Report</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {past.data.imports.map((p) => (
              <tr key={p.id} className="align-top">
                <th scope="row">
                  {when(p.at)}
                  <span className="block text-row-meta text-muted-foreground">{p.by.name}</span>
                </th>
                <td>
                  {p.outcome === "imported" ? <Badge tone="ok">Saved</Badge> : <Badge tone="bad">Nothing saved</Badge>}
                  <span className="block text-row-meta text-muted-foreground">{p.problem ?? `${num(p.summary.new)} added, ${num(p.summary.updated)} updated, ${num(p.summary.rejected)} left out`}</span>
                </td>
                <td className={WIDE}>
                  <a className="underline" href={p.sheet.url} target="_blank" rel="noreferrer">
                    {p.sheet.name}
                  </a>
                </td>
                <td className="text-right">
                  <ReportLink id={p.id} size="sm" />
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </section>
  );
}
