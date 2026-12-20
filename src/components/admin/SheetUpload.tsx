"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { StaffError, canUpload, staff, type SheetIssue, type SheetReport } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { Badge, ErrorNote, Labelled, inputClass } from "./parts";

const MAX_BYTES = 25 * 1024 * 1024;

const SEVERITIES: { key: SheetIssue["severity"]; title: string; open: boolean }[] = [
  { key: "blocking", title: "Cannot upload", open: true },
  { key: "left_out", title: "Rows left out", open: true },
  { key: "warning", title: "Warnings", open: true },
  { key: "note", title: "Notes", open: false },
];

/** What is wrong with the chosen file before it is sent (§38: `.xlsx`, up to 25 MB). */
function fileProblem(file: File | null): string | undefined {
  if (!file) return "Choose the filled data sheet (.xlsx).";
  if (!file.name.toLowerCase().endsWith(".xlsx")) return "Only .xlsx files (the PAP xl sheet template v2).";
  if (file.size > MAX_BYTES) return "The file is larger than 25 MB.";
  return undefined;
}

/**
 * Data sheet upload (§38): a check that saves nothing and lists every missing or inconsistent value, then the upload
 * of the same file with the check's confirm_token. The upload re-checks the file and saves only if every check passes.
 */
export function SheetUpload() {
  const me = useMe();
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string>();
  const [report, setReport] = useState<SheetReport | null>(null);
  const [read, setRead] = useState(false);
  const [busy, setBusy] = useState<"check" | "upload" | null>(null);
  const [error, setError] = useState<unknown>(null);

  if (!canUpload(me)) {
    return <p className="text-note">Uploading data sheets needs the extractor role. Ask an admin to add it to your account.</p>;
  }

  const send = async (step: "check" | "upload") => {
    const bad = fileProblem(file);
    setProblem(bad);
    if (bad || !file) return;
    const form = new FormData();
    form.append("file", file);
    if (step === "upload" && report?.confirm_token) form.append("confirm_token", report.confirm_token);
    setBusy(step);
    setError(null);
    try {
      setReport(await staff<SheetReport>(step === "check" ? "collection-uploads/check" : "collection-uploads", { method: "POST", body: form }));
      setRead(false);
    } catch (e) {
      // 422: not saved, and the full report is in error.details. Anything else: show the error, keep the last report.
      if (e instanceof StaffError && e.status === 422 && e.details && "issues" in e.details) setReport(e.details as unknown as SheetReport);
      else if (e instanceof StaffError && e.code === "confirmation_required") setReport(null);
      setError(e);
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <h1 className="text-section-title font-bold">Upload a data sheet</h1>
      <p className="text-note text-muted-foreground">
        Check the filled sheet first: the check saves nothing and lists every missing or inconsistent value, cell by cell.
        Fix the sheet and check again until it can be uploaded.
      </p>
      <form
        className="flex flex-col gap-3 rounded-md border-2 border-border bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void send("check");
        }}
      >
        <Labelled id="sheet-file" label="Data sheet (.xlsx, up to 25 MB) *" error={problem}>
          <input
            id="sheet-file"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className={inputClass}
            aria-invalid={!!problem}
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setReport(null);
              setError(null);
              setProblem(undefined);
            }}
          />
        </Labelled>
        <Button type="submit" className="self-start" disabled={busy !== null}>
          {busy === "check" ? "Checking…" : "Check the sheet"}
        </Button>
      </form>

      <ErrorNote error={error instanceof StaffError && error.status === 422 ? null : error} />
      {report && <Report report={report} />}

      {report?.can_upload && report.outcome === "ready" && (
        <div className="flex flex-col gap-3 rounded-md border-2 border-foreground bg-card p-4">
          <label className="flex items-start gap-2 text-note">
            <input type="checkbox" checked={read} onChange={(e) => setRead(e.target.checked)} />I have read the problems above. Rows left out
            will not be saved.
          </label>
          <Button className="self-start" disabled={!read || busy !== null} onClick={() => void send("upload")}>
            {busy === "upload" ? "Uploading…" : "Upload"}
          </Button>
        </div>
      )}
    </section>
  );
}

function Report({ report }: { report: SheetReport }) {
  const t = report.totals;
  const tone = report.outcome === "loaded" || report.outcome === "ready" ? "ok" : "bad";
  const outcome = { ready: "Ready to upload", loaded: "Uploaded", rejected: "Rejected", checks_failed: "Checks failed" }[report.outcome];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="flex flex-wrap items-center gap-2 text-row-title font-bold">
          <Badge tone={tone}>{outcome}</Badge>
          {report.headline}
        </p>
        <p className="text-row-meta text-muted-foreground">
          {report.file}
          {report.template_version && ` · template ${report.template_version}`}
          {report.state && ` · state ${report.state}`}
        </p>
        {t && (
          <p className="text-note">
            {t.rows_read} rows read · {t.rows_to_save} to save · {t.rows_left_out} left out · {t.blocking} blocking · {t.warnings} warnings ·{" "}
            {t.notes} notes
          </p>
        )}
      </div>

      {SEVERITIES.map(({ key, title, open }) => {
        const issues = (report.issues ?? []).filter((i) => i.severity === key);
        if (issues.length === 0) return null;
        return (
          <details key={key} open={open} className="rounded-md border-2 border-border bg-card p-3">
            <summary className="cursor-pointer font-bold">
              {title} ({issues.length})
            </summary>
            <ul className="mt-2 flex flex-col divide-y-2 divide-border">
              {issues.map((i, n) => (
                <li key={n} className="py-2 text-note">
                  <p className="font-bold">{i.where}</p>
                  <p>{i.problem}</p>
                  <p className="text-row-meta text-muted-foreground">
                    {i.effect} {i.fix}
                  </p>
                </li>
              ))}
            </ul>
          </details>
        );
      })}

      {(report.tabs ?? []).length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-note">
            <thead>
              <tr className="border-b-2 border-border text-left">
                {["Tab", "Read", "To save", "Left out", "Warnings", "Notes"].map((h) => (
                  <th key={h} scope="col" className="p-2">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(report.tabs ?? []).map((tab) => (
                <tr key={tab.tab} className="border-b border-border">
                  <th scope="row" className="p-2 text-left">
                    {tab.tab}
                  </th>
                  <td className="p-2">{tab.rows_read}</td>
                  <td className="p-2">{tab.rows_to_save}</td>
                  <td className="p-2">{tab.rows_left_out}</td>
                  <td className="p-2">{tab.warnings}</td>
                  <td className="p-2">{tab.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
