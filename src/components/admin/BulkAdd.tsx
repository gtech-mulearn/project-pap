"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { recordPath, staff } from "@/lib/staff/client";
import { ErrorNote, Labelled, Popup, REASON_MAX, actionBarClass, inputClass, useKinds } from "./parts";
import { SourceBox, emptySource, readSource } from "./SourceBox";

type Item = { id: string; label?: string } | string;
/** POST /records/{id}/contests/all-seats and /wards/range (§29, A33): what is (or would be) added, and what exists. */
type BulkAnswer = { check: boolean; saved: boolean; added?: Item[]; already_there?: Item[] };

const itemText = (i: Item) => (typeof i === "string" ? i : (i.label ?? i.id));

/**
 * Add many records in one step, all or nothing (A33): a contest for every seat of a general election, or a range of a
 * local body's wards. Previewed with ?check=1 first; records that exist are listed and not added again.
 */
export function BulkAdd({ mode, parent, prefillSource, onDone, onCancel }: { mode: "contests" | "wards"; parent: string; prefillSource?: string; onDone: () => void; onCancel: () => void }) {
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
  const added = preview?.added ?? [];
  const there = preview?.already_there ?? [];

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
      <Labelled id="bulk-reason" label="Why are you adding them? (required)" hint="Kept in the history of every record added.">
        <textarea id="bulk-reason" className={cn(inputClass, "h-20 py-2")} maxLength={REASON_MAX} value={reason} onChange={(e) => (setReason(e.target.value), touch())} />
      </Labelled>

      {problem && (
        <p role="alert" className="text-note text-destructive">
          {problem}
        </p>
      )}
      <ErrorNote error={error} />
      <div className={actionBarClass}>
        <Button type="submit" size="back" className="h-10 px-5" disabled={busy}>
          {busy && !preview ? "Checking…" : "Preview"}
        </Button>
        <Button type="button" variant="outline" size="back" className="h-10 px-4" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
        <span className="text-row-meta text-muted-foreground">Nothing is saved until you confirm the preview.</span>
      </div>

      {preview && (
        <Popup
          title={added.length ? `Add ${added.length.toLocaleString("en-IN")} ${what}?` : `No new ${what} to add`}
          description={added.length ? "Nothing is saved yet. Either all of them are added, or none." : "Every one of them is already in PAP."}
          busy={busy}
          onClose={() => setPreview(null)}
        >
          {added.length > 0 && <ItemList items={added} />}
          {there.length > 0 && (
            <details className="text-note">
              <summary className="cursor-pointer font-bold">
                {there.length.toLocaleString("en-IN")} already in PAP, not added again
              </summary>
              <ItemList items={there} />
            </details>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <Button type="button" variant="outline" disabled={busy} onClick={() => setPreview(null)}>
              Back to the form
            </Button>
            {added.length > 0 && (
              <Button type="button" disabled={busy} onClick={() => void send(false)}>
                {busy ? "Saving…" : `Add all ${added.length.toLocaleString("en-IN")}`}
              </Button>
            )}
          </div>
        </Popup>
      )}
    </form>
  );
}

const ItemList = ({ items }: { items: Item[] }) => (
  <ul className="mt-1 max-h-64 list-disc overflow-y-auto rounded-md border-2 border-line py-2 pr-3 pl-8 text-note">
    {items.map((i) => (
      <li key={itemText(i)}>{itemText(i)}</li>
    ))}
  </ul>
);
