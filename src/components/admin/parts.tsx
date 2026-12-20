"use client";

import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { StaffError, recordPath, staff, type KindSpec, type RecordDetail } from "@/lib/staff/client";
import type { Option } from "./SearchSelect";

/** Small building blocks of the staff console. */

export const inputClass =
  "h-10 w-full rounded-md border-2 border-input bg-card px-3 text-body outline-none focus-visible:border-foreground aria-invalid:border-destructive";

/** GET /kinds once per tab: the console's form schema. */
export function useKinds() {
  return useQuery({
    queryKey: ["staff", "kinds"],
    queryFn: async () => (await staff<{ kinds: KindSpec[] }>("kinds")).kinds,
    staleTime: Infinity,
  });
}

/** The words a record is known by: its name or title, else the first text value shown, else its ID. */
export function recordTitle(r: RecordDetail): string {
  const shown = (key: string) => r.fields.find((f) => f.key === key)?.shown?.value;
  for (const key of ["name.en", "short_name.en", "title.en", "qualification.en", "role.en", "url", "pin_code", "case_number"]) {
    const v = shown(key);
    if (typeof v === "string" && v) return v;
  }
  const text = r.fields.find((f) => (f.type === "text" || f.type === "plain") && typeof f.shown?.value === "string" && f.shown.value);
  return (text?.shown?.value as string | undefined) ?? r.id;
}

/** A record's readable title, read once (GET /records/{id}); undefined while loading or when it cannot be read. */
export function useRecordTitle(id: string | undefined) {
  const found = useQuery({
    queryKey: ["staff", "record", id],
    enabled: !!id,
    staleTime: 60_000,
    retry: false,
    queryFn: () => staff<RecordDetail>(recordPath(id!)),
  });
  return id && found.error ? "A record that could not be read" : found.data && recordTitle(found.data);
}

/** Live records of the target kinds whose shown text contains `q` (GET /kinds/{kind}/records?q=, 2+ letters, ≤ 50 each). */
export async function searchRecords(targets: string[], q: string, kindName: (code: string) => string): Promise<Option[]> {
  const lists = await Promise.all(
    targets.map((t) =>
      staff<{ records: { id: string; title: string | null; withdrawn: boolean }[] }>(`kinds/${encodeURIComponent(t)}/records?q=${encodeURIComponent(q)}`)
        .then((r) => r.records.filter((rec) => !rec.withdrawn).map((rec) => ({ value: rec.id, label: rec.title ?? rec.id, hint: targets.length > 1 ? kindName(t) : undefined })))
        .catch(() => [] as Option[]),
    ),
  );
  return lists.flat();
}

/** An API refusal or failure, with every field problem (named by `labels`, key → label) and any detail the API sent. */
export function ErrorNote({ error, className, labels }: { error: unknown; className?: string; labels?: Record<string, string> }) {
  if (!error) return null;
  const e = error instanceof StaffError ? error : null;
  const fields = e ? Object.entries(e.fieldErrors) : [];
  const other = e?.details ? Object.entries(e.details).filter(([k]) => k !== "fields") : [];
  return (
    <div role="alert" className={cn("rounded-md border-2 border-destructive bg-card p-3 text-note", className)}>
      <p className="font-bold">{e ? e.message : "Something went wrong."}</p>
      {e && <p className="text-row-meta text-muted-foreground">Code: {e.code}{e.status ? ` · HTTP ${e.status}` : ""}</p>}
      {fields.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {fields.map(([k, v]) => (
            <li key={k}>
              <strong>{labels?.[k] ?? k}</strong>: {v}
            </li>
          ))}
        </ul>
      )}
      {other.length > 0 && (
        <pre className="mt-1 overflow-x-auto whitespace-pre-wrap text-row-meta">{JSON.stringify(Object.fromEntries(other), null, 2)}</pre>
      )}
    </div>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <p role="status" className="text-note text-muted-foreground">
      {label}
    </p>
  );
}

/** A labelled control with its problem under it. */
export function Labelled({ id, label, hint, error, children }: { id: string; label: ReactNode; hint?: ReactNode; error?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-row-title font-bold">
        {label}
      </label>
      {children}
      {hint && <p className="text-row-meta text-muted-foreground">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="text-row-meta text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function Badge({ tone, children }: { tone: "ok" | "warn" | "muted" | "bad"; children: ReactNode }) {
  const tones = {
    ok: "border-foreground bg-card",
    warn: "border-foreground bg-verify",
    muted: "border-border text-muted-foreground",
    bad: "border-destructive text-destructive",
  };
  return <span className={cn("inline-flex items-center rounded-full border-2 px-2 py-0.5 text-row-meta font-bold", tones[tone])}>{children}</span>;
}

export const REASON_MAX = 1000;

/**
 * "Every write needs a reason" (§9), with a preview and a second confirmation (admin notes N17): a reason box and an
 * optional cascade choice; "Preview" runs `onPreview` (the same request with ?check=1: the server checks it and
 * saves nothing) and shows `effect`; then staff tick "I have checked this change" and confirm, which runs `onSubmit`.
 */
export function ReasonAction({
  label,
  busyLabel,
  onSubmit,
  onPreview,
  effect,
  error,
  busy,
  cascade,
  onCancel,
}: {
  label: string;
  busyLabel: string;
  onSubmit: (reason: string) => void;
  /** Resolves when the server accepts the change in check mode; throws its refusal. */
  onPreview?: (reason: string) => Promise<unknown>;
  /** What the change will do, in words (shown in the preview). */
  effect: ReactNode;
  error?: unknown;
  busy: boolean;
  cascade?: { checked: boolean; onChange: (v: boolean) => void; children: string[] };
  onCancel: () => void;
}) {
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | undefined>();
  const [previewed, setPreviewed] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<unknown>(null);
  const [ticked, setTicked] = useState(false);
  const reset = () => (setPreviewed(false), setTicked(false));

  const preview = async () => {
    const text = reason.trim();
    if (!text) return setProblem("Give a reason: it is stored with the change.");
    if (text.length > REASON_MAX) return setProblem(`At most ${REASON_MAX} characters.`);
    setProblem(undefined);
    setCheckError(null);
    if (onPreview) {
      setChecking(true);
      try {
        await onPreview(text);
      } catch (e) {
        setCheckError(e);
        setChecking(false);
        return;
      }
      setChecking(false);
    }
    setPreviewed(true);
  };

  return (
    <form
      className="flex flex-col gap-3 rounded-md border-2 border-border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!previewed) return void preview();
        if (ticked) onSubmit(reason.trim());
      }}
    >
      <Labelled id="action-reason" label="Reason (required)" error={problem}>
        <textarea id="action-reason" className={cn(inputClass, "h-20 py-2")} value={reason} onChange={(e) => (setReason(e.target.value), reset())} aria-invalid={!!problem} maxLength={REASON_MAX} />
      </Labelled>
      {cascade && (
        <label className="flex items-start gap-2 text-note">
          <input type="checkbox" checked={cascade.checked} onChange={(e) => (cascade.onChange(e.target.checked), reset())} />
          <span>
            Also withdraw the records that belong to this one:
            <span className="block text-row-meta text-muted-foreground">{cascade.children.join(", ")}</span>
          </span>
        </label>
      )}
      <ErrorNote error={checkError ?? error} />
      {previewed && (
        <section aria-label="Preview" className="flex flex-col gap-2 rounded-md border-2 border-foreground p-3 text-note">
          <p className="font-bold">Preview: nothing is saved yet.</p>
          <div>{effect}</div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={ticked} onChange={(e) => setTicked(e.target.checked)} />I have checked this change.
          </label>
        </section>
      )}
      <div className="flex gap-2">
        {previewed ? (
          <Button type="submit" disabled={busy || !ticked}>
            {busy ? busyLabel : `Confirm: ${label.charAt(0).toLowerCase()}${label.slice(1)}`}
          </Button>
        ) : (
          <Button type="submit" disabled={checking}>
            {checking ? "Checking…" : "Preview"}
          </Button>
        )}
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
