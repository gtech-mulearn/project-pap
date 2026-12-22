"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { recordPath, staff } from "@/lib/staff/client";
import { ErrorNote, Labelled, REASON_MAX, inputClass, useKinds } from "./parts";
import { SourceBox, emptySource, readSource } from "./SourceBox";

type Item = { id: string; label?: string } | string;
/** POST /records/{id}/contests/all-seats and /wards/range (§29, A33): what is (or would be) added, and what exists. */
type BulkAnswer = { check: boolean; saved: boolean; added?: Item[]; already_there?: Item[] };

const itemText = (i: Item) => (typeof i === "string" ? i : (i.label ?? i.id));

/**
 * Add many records in one step, all or nothing (A33): a contest for every seat of a general election, or a range of a
 * local body's wards. Previewed with ?check=1 first; records that exist are listed and not added again.
 */
export function BulkAdd({ mode, parent, prefillSource, onDone }: { mode: "contests" | "wards"; parent: string; prefillSource?: string; onDone: () => void }) {
  const [from, setFrom] = useState("1");
  const [to, setTo] = useState("");
  const [year, setYear] = useState("");
  const [reason, setReason] = useState("");
  // A `next` offer's body carries the source the parent cites (as RecordForm's prefillSource).
  const [source, setSource] = useState(() =>
    prefillSource ? { ...emptySource("existing"), id: prefillSource, idLabel: "The source the earlier record cites" } : emptySource("link"),
  );
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [preview, setPreview] = useState<BulkAnswer | null>(null);
  const [busy, setBusy] = useState(false);
  const touch = () => (setPreview(null), setError(null));
  const what = mode === "contests" ? "contests" : "wards";
  const kinds = useKinds();

  const send = async (check: boolean) => {
    const src = readSource(source);
    const why = reason.trim();
    const whole = /^[1-9]\d{0,3}$/;
    const found =
      mode === "wards" && (!whole.test(from.trim()) || !whole.test(to.trim()) || Number(to) < Number(from))
        ? "Give the first and last ward numbers: whole numbers from 1, the last not below the first."
        : mode === "wards" && !/^\d{4}$/.test(year.trim())
          ? "Give the delimitation year, four digits such as 2025."
          : (src.error ?? (why ? null : "Give a reason: it is stored with the change."));
    setProblem(found);
    if (found) return;
    setBusy(true);
    setError(null);
    try {
      const body = { reason: why, source: src.source, ...(mode === "wards" && { from: Number(from), to: Number(to), delimitation_year: Number(year) }) };
      const answer = await staff<BulkAnswer>(recordPath(parent, mode === "contests" ? "/contests/all-seats" : "/wards/range"), { method: "POST", body, check });
      if (check) setPreview(answer);
      else {
        toast.success(`${answer.added?.length ?? 0} ${what} added. Their values show a ? until a checker verifies them.`);
        onDone();
      }
    } catch (e) {
      setPreview(null);
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void send(true);
      }}
    >
      {mode === "wards" && (
        <div className="grid gap-4 md:grid-cols-3">
          <Labelled id="bulk-from" label="First ward number">
            <input id="bulk-from" inputMode="numeric" className={inputClass} value={from} onChange={(e) => (setFrom(e.target.value), touch())} />
          </Labelled>
          <Labelled id="bulk-to" label="Last ward number">
            <input id="bulk-to" inputMode="numeric" className={inputClass} placeholder="74" value={to} onChange={(e) => (setTo(e.target.value), touch())} />
          </Labelled>
          <Labelled id="bulk-year" label="Delimitation year" hint="The year the wards were drawn.">
            <input id="bulk-year" inputMode="numeric" className={inputClass} placeholder="2025" value={year} onChange={(e) => (setYear(e.target.value), touch())} />
          </Labelled>
        </div>
      )}
      <SourceBox value={source} editing={false} kind={kinds.data?.find((k) => k.kind === (mode === "contests" ? "contest" : "ward"))} reason={reason} onChange={(s) => (setSource(s), touch())} />
      <Labelled id="bulk-reason" label="Reason (required)" hint="Stored with every record added.">
        <textarea id="bulk-reason" className={cn(inputClass, "h-20 py-2")} maxLength={REASON_MAX} value={reason} onChange={(e) => (setReason(e.target.value), touch())} />
      </Labelled>

      {problem && (
        <p role="alert" className="text-note text-destructive">
          {problem}
        </p>
      )}
      <ErrorNote error={error} />
      {preview && (
        <section aria-label="Preview" className="rounded-md border-2 border-foreground bg-card p-4 text-note">
          <p className="font-bold">
            Preview: nothing is saved yet. {preview.added?.length ?? 0} {what} will be added.
          </p>
          {(preview.added?.length ?? 0) > 0 && (
            <ul className="mt-2 max-h-64 list-disc overflow-y-auto pl-5">
              {preview.added!.map((i) => (
                <li key={itemText(i)}>{itemText(i)}</li>
              ))}
            </ul>
          )}
          {(preview.already_there?.length ?? 0) > 0 && (
            <>
              <p className="mt-2 font-bold">Already in PAP, so not added again ({preview.already_there!.length}):</p>
              <ul className="mt-1 max-h-40 list-disc overflow-y-auto pl-5 text-muted-foreground">
                {preview.already_there!.map((i) => (
                  <li key={itemText(i)}>{itemText(i)}</li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      <div className="sticky bottom-0 flex flex-wrap gap-2 border-t-2 border-border bg-background py-3">
        <Button type="submit" variant={preview ? "outline" : "default"} disabled={busy}>
          {busy && !preview ? "Checking…" : preview ? "Preview again" : "Preview"}
        </Button>
        <Button type="button" disabled={busy || !preview || !preview.added?.length} onClick={() => void send(false)}>
          {busy && preview ? "Saving…" : `Add all ${what}`}
        </Button>
      </div>
    </form>
  );
}
