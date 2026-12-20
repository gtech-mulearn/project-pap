"use client";

import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { StaffError, staff, type KindSpec } from "@/lib/staff/client";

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

/** "Every write needs a reason" (§9): a reason box, an optional cascade choice, and the action. */
export function ReasonAction({
  label,
  busyLabel,
  onSubmit,
  error,
  busy,
  cascade,
  onCancel,
}: {
  label: string;
  busyLabel: string;
  onSubmit: (reason: string) => void;
  error?: unknown;
  busy: boolean;
  cascade?: { checked: boolean; onChange: (v: boolean) => void; children: string[] };
  onCancel: () => void;
}) {
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | undefined>();
  return (
    <form
      className="flex flex-col gap-3 rounded-md border-2 border-border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const text = reason.trim();
        if (!text) return setProblem("Give a reason: it is stored with the change.");
        if (text.length > REASON_MAX) return setProblem(`At most ${REASON_MAX} characters.`);
        setProblem(undefined);
        onSubmit(text);
      }}
    >
      <Labelled id="action-reason" label="Reason (required)" error={problem}>
        <textarea id="action-reason" className={cn(inputClass, "h-20 py-2")} value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={!!problem} maxLength={REASON_MAX} />
      </Labelled>
      {cascade && (
        <label className="flex items-start gap-2 text-note">
          <input type="checkbox" checked={cascade.checked} onChange={(e) => cascade.onChange(e.target.checked)} />
          <span>
            Also withdraw the records that belong to this one:
            <span className="block text-row-meta text-muted-foreground">{cascade.children.join(", ")}</span>
          </span>
        </label>
      )}
      <ErrorNote error={error} />
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          {busy ? busyLabel : label}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
