"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui";
import { cn } from "@/lib/utils";
import { StaffError, staff } from "@/lib/staff/client";
import { ErrorNote, Labelled, REASON_MAX, inputClass, useKinds } from "./parts";
import { SourceBox, emptySource, readSource } from "./SourceBox";

/** POST /kinds/{kind}/import (§29, A29): what the file adds, changes and leaves, and its problems by row and column. */
type ImportReport = {
  check?: boolean;
  saved?: boolean;
  rows: number;
  added: { row: number; id: string }[];
  changed: { row: number; id: string; fields: string[] }[];
  unchanged: { row: number; id: string }[];
  problems: { row: number; column: string | null; message: string }[];
  unknown_columns: string[];
};

/** The import's limit (the server checks it too). */
const MAX_CSV_BYTES = 2 * 1024 * 1024;

/**
 * "Export CSV" and "Import CSV" on a kind's table (A29). The export downloads every record matching the table's
 * filters (`filters`: q, withdrawn, unverified, sort). The import, for editors, is all or nothing: previewed with
 * ?check=1, then confirmed; a file with any problem saves nothing.
 */
export function CsvTransfer({ kind, filters, canImport }: { kind: string; filters: URLSearchParams; canImport: boolean }) {
  const [open, setOpen] = useState(false);
  const query = filters.toString();
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {/* The staff proxy passes the file straight through, so a plain link downloads it. */}
        <a href={`/api/staff/kinds/${encodeURIComponent(kind)}/export${query ? `?${query}` : ""}`} download className={buttonVariants({ variant: "outline" })}>
          Export CSV
        </a>
        {canImport && (
          <Button type="button" variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
            Import CSV
          </Button>
        )}
      </div>
      {canImport && open && <CsvImport kind={kind} onClose={() => setOpen(false)} />}
    </div>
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
  const touch = () => (setReport(null), setError(null));

  const send = async (check: boolean) => {
    const src = readSource(source);
    const why = reason.trim();
    const found = !file
      ? "Choose a CSV file."
      : file.size > MAX_CSV_BYTES
        ? "The file is larger than 2 MB. Split it into smaller files."
        : (src.error ?? (why ? null : "Give a reason: it is stored with every change."));
    setProblem(found);
    if (found || !file) return;
    const form = new FormData();
    form.append("file", file);
    form.append("reason", why);
    if (src.source) form.append("source", JSON.stringify(src.source));
    setBusy(true);
    setError(null);
    try {
      const answer = await staff<ImportReport>(`kinds/${encodeURIComponent(kind)}/import`, { method: "POST", body: form, check });
      setReport(answer);
      if (!check) await queryClient.invalidateQueries({ queryKey: ["staff", "table", kind] });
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
    <form
      className="flex flex-col gap-4 rounded-md border-2 border-border bg-card p-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void send(true);
      }}
    >
      <div>
        <h2 className="text-row-title font-bold">Import CSV</h2>
        <p className="text-note text-muted-foreground">
          Use a file in the columns of “Export CSV”, saved as CSV UTF-8 (at most 2 MB and 2,000 rows). A row with an ID changes that record; a row without one adds a record. An empty
          cell changes nothing. All or nothing: if any row has a problem, nothing is saved.
        </p>
      </div>
      <Labelled id="csv-file" label="CSV file">
        <input
          id="csv-file"
          type="file"
          accept=".csv,text/csv"
          className="text-note"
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
      {report && <ImportResult report={report} />}

      <div className="flex flex-wrap gap-2">
        {!saved && (
          <Button type="submit" variant={report ? "outline" : "default"} disabled={busy}>
            {busy && !report ? "Checking…" : report ? "Preview again" : "Preview"}
          </Button>
        )}
        {!saved && (
          <Button type="button" disabled={busy || !ready} onClick={() => void send(false)}>
            {busy && report ? "Saving…" : "Confirm: import"}
          </Button>
        )}
        <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
          {saved ? "Close" : "Cancel"}
        </Button>
      </div>
    </form>
  );
}

const recordLink = (id: string) => (
  <Link href={`/admin/record?id=${encodeURIComponent(id)}`} className="underline" target="_blank" rel="noreferrer">
    {id}
  </Link>
);

function ImportResult({ report }: { report: ImportReport }) {
  const saved = report.saved === true;
  const bad = report.problems.length > 0;
  return (
    <section aria-label={saved ? "Import result" : "Preview"} role="status" className="flex flex-col gap-2 rounded-md border-2 border-foreground p-3 text-note">
      <p className="font-bold">
        {saved ? "Imported." : bad ? `${report.problems.length} problem(s) in the file: nothing can be saved. Fix the file and preview again.` : "Preview: nothing is saved yet."}{" "}
        {report.rows} {report.rows === 1 ? "row" : "rows"} read: {report.added.length} {saved ? "added" : "to add"}, {report.changed.length} {saved ? "changed" : "to change"},{" "}
        {report.unchanged.length} unchanged.
      </p>
      {saved && report.added.length + report.changed.length > 0 && <p>The values show a ? until a checker verifies them.</p>}
      {bad && (
        <div className="relative overflow-x-auto">
          <table className="w-full text-left">
            <caption className="sr-only">Problems in the file</caption>
            <thead>
              <tr>
                <th scope="col" className="p-1">Row</th>
                <th scope="col" className="p-1">Column</th>
                <th scope="col" className="p-1">Problem</th>
              </tr>
            </thead>
            <tbody>
              {report.problems.map((p, i) => (
                <tr key={i}>
                  <td className="p-1">{p.row}</td>
                  <td className="p-1">{p.column ?? "—"}</td>
                  <td className="p-1">{p.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {report.unknown_columns.length > 0 && <p>Columns not read (unknown headings): {report.unknown_columns.join(", ")}.</p>}
      {report.added.length > 0 && (
        <details>
          <summary>{saved ? "Added" : "To add"} ({report.added.length})</summary>
          <ul className="max-h-48 list-disc overflow-y-auto pl-5">
            {report.added.map((a) => (
              <li key={a.row}>
                Row {a.row}: {saved ? recordLink(a.id) : "a new record"}
              </li>
            ))}
          </ul>
        </details>
      )}
      {report.changed.length > 0 && (
        <details>
          <summary>{saved ? "Changed" : "To change"} ({report.changed.length})</summary>
          <ul className="max-h-48 list-disc overflow-y-auto pl-5">
            {report.changed.map((c) => (
              <li key={c.row}>
                Row {c.row}: {recordLink(c.id)} · {c.fields.join(", ")}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
