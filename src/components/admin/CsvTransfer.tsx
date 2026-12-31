"use client";

import { useQueryClient } from "@tanstack/react-query";
import { DownloadIcon, UploadIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "./Button";
import { consoleRoutes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { StaffError, staff } from "@/lib/staff/client";
import { ChangeTable } from "./ChangeTable";
import { DataTable } from "./DataTable";
import type { Change } from "./liveData";
import { ErrorNote, Labelled, Loading, Popup, REASON_MAX, inputClass, useKinds, fileClass } from "./parts";
import { SourceBox, emptySource, readSource } from "./SourceBox";

type ImportRow = { row: number; id: string; label?: string | null; changes?: Change[] };

/** POST /kinds/{kind}/import (§29, A29): what the file adds, changes and leaves, and its problems by row and column. */
type ImportReport = {
  check?: boolean;
  saved?: boolean;
  rows: number;
  added: ImportRow[];
  changed: ImportRow[];
  unchanged: { row: number; id: string }[];
  problems: { row: number; column: string | null; message: string }[];
  duplicates?: { row: number; same_as_row: number }[];
  unknown_columns: string[];
};

/** The import's limit (the server checks it too). */
const MAX_FILE_BYTES = 2 * 1024 * 1024;

/**
 * "Export CSV" and "Import" on a kind's table (A29). The export downloads every record matching the table's
 * filters (`filters`: q, withdrawn, unverified, sort). The import, for editors, takes an
 * Excel or CSV file made from the downloadable template. It is all or nothing: previewed with ?check=1, approved, then
 * confirmed; a file with any problem saves nothing.
 */
export function CsvTransfer({ kind, filters, canImport }: { kind: string; filters: URLSearchParams; canImport: boolean }) {
  const [open, setOpen] = useState(false);
  const query = filters.toString();
  return (
    <>
      <Button asChild variant="outline">
        {/* The staff proxy passes the file straight through, so a plain link downloads it. */}
        <a href={`/api/staff/kinds/${encodeURIComponent(kind)}/export${query ? `?${query}` : ""}`} download title="Download every record that matches the filters">
          <DownloadIcon aria-hidden className="size-4" />
          Export CSV
        </a>
      </Button>
      {canImport && (
        <Button type="button" variant="outline" onClick={() => setOpen(true)}>
          <UploadIcon aria-hidden className="size-4" />
          Import
        </Button>
      )}
      {canImport && open && <CsvImport kind={kind} onClose={() => setOpen(false)} />}
    </>
  );
}

function CsvImport({ kind, onClose }: { kind: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const kinds = useKinds();
  const [file, setFile] = useState<File | null>(null);
  const [reason, setReason] = useState("");
  // "keep": no source sent, which is fine for rows that only change records.
  const [source, setSource] = useState(() => emptySource("keep"));
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [busy, setBusy] = useState(false);
  /** The preview was approved: the next step is the final summary. */
  const [approved, setApproved] = useState(false);
  const touch = () => (setReport(null), setError(null), setApproved(false));

  const send = async (check: boolean) => {
    const src = readSource(source);
    const why = reason.trim();
    const found = !file
      ? "Choose an Excel or CSV file."
      : file.size > MAX_FILE_BYTES
        ? "The file is larger than 2 MB. Split it into smaller files."
        : (src.error ?? (why ? null : "Give a reason: it is stored with every change."));
    setProblem(found);
    if (found || !file) return;
    const form = new FormData();
    form.append("file", file);
    form.append("reason", why);
    if (src.source) form.append("source", JSON.stringify(src.source));
    setBusy(true);
    setApproved(false);
    setError(null);
    try {
      const answer = await staff<ImportReport>(`kinds/${encodeURIComponent(kind)}/import`, { method: "POST", body: form, check });
      setReport(answer);
      if (!check) await queryClient.invalidateQueries({ queryKey: ["staff"] });
    } catch (e) {
      // A file with problems answers 422 import_problems with the whole report in details: show it as a report.
      if (e instanceof StaffError && e.code === "import_problems" && e.details) setReport({ ...(e.details as ImportReport), check: true });
      else {
        setReport(null);
        setError(e);
      }
    } finally {
      setBusy(false);
    }
  };

  const saved = report?.saved === true;
  const ready = report && !saved && report.problems.length === 0 && report.added.length + report.changed.length > 0;

  return (
    <Popup title="Import from a file" description="Add or correct many records from one Excel or CSV file. If any row has a problem, nothing is saved." busy={busy} form onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void send(true);
        }}
      >
        <div className="flex flex-wrap items-center gap-2 text-note">
          <strong>1. Get the template</strong>
          {(["xlsx", "csv"] as const).map((as) => (
            <Button key={as} asChild size="sm" variant="outline">
              <a href={`/api/staff/kinds/${encodeURIComponent(kind)}/import-template?as=${as}`} download>
                <DownloadIcon aria-hidden className="size-4" />
                {as === "xlsx" ? "Excel template" : "CSV template"}
              </a>
            </Button>
          ))}
          <span className="text-muted-foreground">It lists every column, the rules, the accepted values and an example.</span>
        </div>
        <ul className="list-disc rounded-md bg-background py-3 pr-4 pl-8 text-note">
          <li>To correct records, you can also start from Export CSV. Save a CSV file as CSV UTF-8.</li>
          <li>A row with an ID corrects that record. A row without one adds a record.</li>
          <li>An empty cell changes nothing.</li>
          <li>At most 2 MB and 2,000 rows.</li>
        </ul>
        <Labelled id="csv-file" label="2. Choose your filled file (Excel or CSV)">
          <input
            id="csv-file"
            type="file"
            accept=".xlsx,.csv,text/csv"
            className={fileClass}
            onChange={(e) => (setFile(e.target.files?.[0] ?? null), touch())}
          />
        </Labelled>
        <SourceBox value={source} editing kind={kinds.data?.find((k) => k.kind === kind)} reason={reason} onChange={(s) => (setSource(s), touch())} />
        <p className="-mt-2 text-row-meta text-muted-foreground">Needed when the file adds records. For rows that only change records, each value keeps the source of the value it corrects.</p>
        <Labelled id="csv-reason" label="Reason (required)" hint="Stored with every change.">
          <textarea id="csv-reason" className={cn(inputClass, "h-20 py-2")} maxLength={REASON_MAX} value={reason} onChange={(e) => (setReason(e.target.value), touch())} />
        </Labelled>

        {problem && (
          <p role="alert" className="text-note text-destructive">
            {problem}
          </p>
        )}
        <ErrorNote error={error} />
        {busy && <Loading label={approved ? "Saving the records…" : "Checking the file against the database…"} />}
        {report && <ImportResult report={report} />}
        {ready && approved && (
          <div className="rounded-sm border border-l-4 border-foreground p-3 text-note">
            <p className="font-bold">Final confirmation</p>
            <p>
              {report.added.length} {report.added.length === 1 ? "record" : "records"} will be added and {report.changed.length} changed: {report.added.length + report.changed.length} in total. Press Import to save them.
            </p>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
            {saved ? "Close" : "Cancel"}
          </Button>
          {!saved && (
            <Button type="submit" variant={ready ? "outline" : "default"} disabled={busy}>
              {busy && !report ? "Checking…" : report ? "Preview again" : "Preview"}
            </Button>
          )}
          {ready && !approved && (
            <Button type="button" disabled={busy} onClick={() => setApproved(true)}>
              Approve and continue
            </Button>
          )}
          {ready && approved && (
            <Button type="button" disabled={busy} onClick={() => void send(false)}>
              {busy ? "Saving…" : "Import"}
            </Button>
          )}
        </div>
      </form>
    </Popup>
  );
}

const recordLink = (id: string, label?: string | null) => (
  <Link href={consoleRoutes.record(id)} className="underline" target="_blank" rel="noreferrer">
    {label ?? id}
  </Link>
);

function ImportResult({ report }: { report: ImportReport }) {
  const saved = report.saved === true;
  const bad = report.problems.length > 0;
  return (
    <section aria-label={saved ? "Import result" : "Preview"} role="status" className="flex flex-col gap-2 rounded-sm border border-input bg-background p-3 text-note">
      <p className="font-bold">
        {saved ? "Imported." : bad ? `${report.problems.length} problem(s) in the file: nothing can be saved. Fix the file and preview again.` : "Preview: nothing is saved yet."}{" "}
        {report.rows} {report.rows === 1 ? "row" : "rows"} read: {report.added.length} {saved ? "added" : "to add"}, {report.changed.length} {saved ? "changed" : "to change"},{" "}
        {report.unchanged.length} unchanged.
      </p>
      {saved && report.added.length + report.changed.length > 0 && <p>The values show a ? until a checker verifies them.</p>}
      {bad && (
        <DataTable>
            <caption className="sr-only">Problems in the file</caption>
            <thead>
              <tr>
                <th scope="col">Row</th>
                <th scope="col">Column</th>
                <th scope="col">Problem</th>
              </tr>
            </thead>
            <tbody>
              {report.problems.map((p, i) => (
                <tr key={i}>
                  <td>{p.row}</td>
                  <td>{p.column ?? "—"}</td>
                  <td>{p.message}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
      )}
      {!!report.duplicates?.length && <p>Repeated rows: {report.duplicates.map((d) => `row ${d.row} is the same record as row ${d.same_as_row}`).join("; ")}.</p>}
      {report.unknown_columns.length > 0 && <p>Columns not read (unknown headings): {report.unknown_columns.join(", ")}.</p>}
      <Rows title={saved ? "Added" : "To add"} rows={report.added} saved={saved} isNew />
      <Rows title={saved ? "Changed" : "To change"} rows={report.changed} saved={saved} />
    </section>
  );
}

const ROWS_SHOWN = 50;

/** The rows added or changed, each with its values now and in the file. */
function Rows({ title, rows, saved, isNew }: { title: string; rows: ImportRow[]; saved: boolean; isNew?: boolean }) {
  const [all, setAll] = useState(false);
  if (rows.length === 0) return null;
  return (
    <details open={!saved}>
      <summary className="cursor-pointer font-bold">
        {title} ({rows.length})
      </summary>
      <ul className="mt-2 flex max-h-96 flex-col gap-3 overflow-y-auto">
        {(all ? rows : rows.slice(0, ROWS_SHOWN)).map((r) => (
          <li key={r.row} className="flex flex-col gap-1">
            <span>
              Row {r.row}: {isNew && !saved ? <strong>{r.label ?? "a new record"}</strong> : recordLink(r.id, r.label)}
            </span>
            <ChangeTable changes={r.changes ?? []} caption={`Values of row ${r.row}`} isNew={isNew} />
          </li>
        ))}
      </ul>
      {!all && rows.length > ROWS_SHOWN && (
        <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => setAll(true)}>
          Show all {rows.length}
        </Button>
      )}
    </details>
  );
}
