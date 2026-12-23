"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { formatPaise } from "@/lib/api/format";
import { cn } from "@/lib/utils";
import {
  StaffError,
  formText,
  paiseToRupees,
  parseValue,
  recordPath,
  rupeesToPaise,
  staff,
  type FieldSpec,
  type KindSpec,
  type NextOffer,
  type RecordDetail,
} from "@/lib/staff/client";
import { fieldLabels } from "./catalogue";
import { FieldInput, optionLabel } from "./FieldInput";
import { fieldApplies } from "./hints";
import { ErrorNote, Labelled, REASON_MAX, WarningList, codesToAccept, inputClass, useRecordTitle, withAccepted, type SaveWarning } from "./parts";
import { SourceBox, emptySource, readSource } from "./SourceBox";

type Change = { field: string; before: { value: unknown } | null; after: { value: unknown } | null };
/** A write's answer (§29): `changed`/`unchanged` for a correction, `id`/`values` for a new record. */
export type WriteAnswer = {
  check: boolean;
  saved: boolean;
  id: string;
  changed?: Change[];
  unchanged?: string[];
  values?: Record<string, { value: unknown }>;
  warnings?: SaveWarning[];
  /** Follow-on records the console can offer after the save (A33). */
  next?: NextOffer[];
};

/** A form's text for a stored value (amounts in rupees). */
const asText = (f: FieldSpec, value: unknown) => (f.type === "paise" ? paiseToRupees(value) : formText(value));

/**
 * Add a record (`record` absent: POST /kinds/{kind}/records, a source required) or correct one (PATCH /records/{id}
 * with only the changed fields and, as `expected`, the claim each changed field showed). Both are previewed with
 * ?check=1 first and saved only on "Confirm and save" (admin notes N17). Added on its `parent`'s page (A33, N50), it
 * goes to POST /records/{parent}/add/{kind}: the server fills the parent field, so it is neither shown nor sent.
 * `prefill` and `prefillSource` start a new record with values (and a source ID) already filled in, such as a `next` offer.
 */
export function RecordForm({
  kind,
  record,
  parent,
  prefill = {},
  prefillSource,
  onSaved,
}: {
  kind: KindSpec;
  record?: RecordDetail;
  parent?: { id: string; field: string };
  prefill?: Record<string, unknown>;
  prefillSource?: string;
  onSaved: (id: string, answer: WriteAnswer) => void;
}) {
  const editing = !!record;
  // A source cites itself: its form has no Source box (admin notes N39, A30).
  const citesItself = kind.kind === "source_record";
  // A correction cannot change the fields that are part of the ID (create_only).
  // A new record must also have every `required_on_create` field (a person's Malayalam name, A2). The parent field is the server's.
  const fields = useMemo(
    () =>
      editing
        ? kind.fields.filter((f) => !f.create_only)
        : kind.fields.filter((f) => f.key !== parent?.field).map((f) => (f.required_on_create ? { ...f, required: true } : f)),
    [kind, editing, parent?.field],
  );
  const shown = useMemo(() => new Map(record?.fields.map((f) => [f.key, f.shown]) ?? []), [record]);
  const labels = useMemo(() => fieldLabels(kind.fields), [kind]);
  const original = useMemo(() => Object.fromEntries(fields.map((f) => [f.key, asText(f, shown.get(f.key)?.value)])), [fields, shown]);

  // A new record starts with any required code that has only one choice (currency_code: INR) already picked.
  // Read once: the form is opened afresh for each record (and `prefill` comes from the page's address).
  const [initial] = useState<Record<string, string>>(() =>
    editing
      ? original
      : Object.fromEntries(
          fields.map((f) => [f.key, f.key in prefill ? asText(f, prefill[f.key]) : f.type === "code" && f.required && f.codes?.length === 1 ? f.codes[0] : ""]),
        ),
  );
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [reason, setReason] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const [source, setSource] = useState(() =>
    prefillSource ? { ...emptySource("existing"), id: prefillSource, idLabel: "The source the earlier record cites" } : emptySource(editing ? "keep" : "link"),
  );
  const [forceNew, setForceNew] = useState(false);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const [preview, setPreview] = useState<WriteAnswer | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  // The preview's warnings that the save must accept (§29 "Warnings before a save").
  const toAccept = codesToAccept(preview?.warnings);

  // Leaving with unsaved changes asks first (N16).
  const dirty = reason.trim() !== "" || fields.some((f) => (values[f.key] ?? "") !== (initial[f.key] ?? ""));
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const touch = () => {
    setPreview(null);
    setError(null);
  };

  const visible = fields.filter((f) => fieldApplies(kind.kind, f.key, values));
  const applies = (f: FieldSpec) => fieldApplies(kind.kind, f.key, values);

  /** The request body, or the problems found before sending. */
  const build = (): { body?: Record<string, unknown>; problems: Record<string, string> } => {
    const found: Record<string, string> = {};
    const out: Record<string, unknown> = {};
    const expected: Record<string, string> = {};
    for (const f of fields) {
      if (!applies(f)) continue;
      const raw = values[f.key] ?? "";
      // A correction sends only what changed (a stored value is never re-checked here).
      if (editing && raw.trim() === original[f.key].trim()) continue;
      const parsed = parseValue(f, f.type === "paise" ? rupeesToPaise(raw) : raw);
      if (parsed.error) found[f.key] = f.type === "paise" ? "Give the amount in rupees, in figures: 1,20,00,000 or 1200000.50." : parsed.error;
      else if (editing) {
        if (parsed.value === undefined) {
          found[f.key] = f.required ? "This field is required." : "To remove a value, use Clear on the record page.";
          continue;
        }
        out[f.key] = parsed.value;
        const claim = shown.get(f.key)?.claim_id;
        if (claim) expected[f.key] = claim;
      } else if (parsed.value === undefined) {
        if (f.required) found[f.key] = "This field is required.";
      } else out[f.key] = parsed.value;
    }
    const why = reason.trim();
    if (!why) found.reason = "Give a reason: it is stored with the change.";
    else if (why.length > REASON_MAX) found.reason = `At most ${REASON_MAX} characters.`;
    if (editing && Object.keys(out).length === 0 && Object.keys(found).length === 0) found.form = "Nothing changed: the new values are the same as the current ones.";

    const src = citesItself ? {} : readSource(source);
    if (src.error) found.source = src.error;

    if (Object.keys(found).length) return { problems: found };
    return {
      problems: {},
      body: {
        values: out,
        reason: why,
        ...(src.source ? { source: src.source } : {}),
        ...(editing ? { expected } : forceNew ? { force_new: true } : {}),
      },
    };
  };

  const send = async (check: boolean) => {
    const { body, problems: found } = build();
    setProblems(found);
    if (!body) {
      // The sticky action bar can hide the message: bring the first problem into view (and focus it when it is a field).
      requestAnimationFrame(() => {
        const first = formRef.current?.querySelector<HTMLElement>("[aria-invalid='true'], p.text-destructive");
        first?.scrollIntoView({ block: "center" });
        if (first?.matches("input, textarea, select, button")) first.focus({ preventScroll: true });
      });
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const path = editing
        ? recordPath(record.id)
        : parent
          ? recordPath(parent.id, `/add/${encodeURIComponent(kind.kind)}?via=${encodeURIComponent(parent.field)}`)
          : `kinds/${encodeURIComponent(kind.kind)}/records`;
      const answer = await staff<WriteAnswer>(path, { method: editing ? "PATCH" : "POST", body: check ? body : withAccepted(body, toAccept), check });
      if (check) {
        setPreview(answer);
        setAccepted(false);
      }
      else {
        setValues(initial);
        setReason("");
        onSaved(answer.id, answer);
      }
    } catch (err) {
      setPreview(null);
      setError(err);
      if (err instanceof StaffError) {
        const found = err.fieldErrors;
        // A refused source detail comes as a 400 whose message names it (`source.title_ml`, details null): show it in the Source box.
        const sourceProblem = err.message.includes("`source") ? err.message : Object.entries(found).find(([k]) => k === "source" || k.startsWith("source."))?.[1];
        setProblems((p) => ({ ...p, ...found, ...(sourceProblem && { source: sourceProblem }) }));
      }
    } finally {
      setBusy(false);
    }
  };

  const duplicate = error instanceof StaffError && error.code === "possible_duplicate";
  // 409 possible_duplicate: ErrorNote links the people in `details.same_name`.
  const exists = error instanceof StaffError && error.code === "exists" ? String(error.details?.id ?? "") : "";

  // Warnings the console can see by itself (N16), used only while the server sends none of its own (A12).
  const warnings: string[] = [];
  const serverWarns = !!preview?.warnings;
  if (!serverWarns && editing && kind.kind === "person" && !(values["name.ml"] ?? "").trim()) warnings.push("The Malayalam name is empty. Add it if you can (Name (Malayalam)).");
  const reVerified = serverWarns ? [] : (preview?.changed?.filter((c) => shown.get(c.field)?.verified).map((c) => labels[c.field] ?? c.field) ?? []);
  if (reVerified.length) warnings.push(`A checker already verified ${reVerified.join(", ")}. After saving, the new value shows ? again until a checker verifies it.`);

  return (
    <form
      ref={formRef}
      className="flex flex-col gap-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void send(true);
      }}
    >
      {[
        { title: "Required", list: visible.filter((f) => f.required) },
        { title: "Optional", list: visible.filter((f) => !f.required) },
      ].map(
        (group) =>
          group.list.length > 0 && (
            <fieldset key={group.title} className="flex flex-col gap-3">
              <legend className="mb-2 text-row-title font-bold">
                {group.title} ({group.list.length})
              </legend>
              <div className="grid gap-4 md:grid-cols-2">
                {group.list.map((f) => (
                  <FieldInput
                    key={f.key}
                    kind={kind.kind}
                    idPrefix={editing ? "edit" : "new"}
                    field={f}
                    value={values[f.key] ?? ""}
                    values={values}
                    error={problems[f.key]}
                    onChange={(v) => {
                      setValues((s) => ({ ...s, [f.key]: v }));
                      touch();
                    }}
                  />
                ))}
              </div>
            </fieldset>
          ),
      )}

      {!citesItself && (
        <SourceBox
          value={source}
          editing={editing}
          reason={reason}
          problem={problems.source}
          onChange={(s) => {
            setSource(s);
            touch();
          }}
        />
      )}

      <Labelled id="reason" label="Reason (required)" hint="Stored with the change and shown in the record's history." error={problems.reason}>
        <textarea
          id="reason"
          className={cn(inputClass, "h-20 py-2")}
          maxLength={REASON_MAX}
          placeholder="Added from the 2026 results sheet of the Kerala Legislative Assembly"
          value={reason}
          aria-invalid={!!problems.reason}
          onChange={(e) => (setReason(e.target.value), touch())}
        />
      </Labelled>

      {problems.form && <p className="text-note text-destructive">{problems.form}</p>}
      <ErrorNote error={error} labels={labels} />
      {duplicate && (
        <label className="flex items-center gap-2 text-note">
          <input type="checkbox" checked={forceNew} onChange={(e) => (setForceNew(e.target.checked), touch())} />
          It really is a different record: add it anyway.
        </label>
      )}
      {exists && (
        <p className="text-note">
          <Link className="underline" href={`/admin/record?id=${encodeURIComponent(exists)}`}>
            Open the existing record
          </Link>{" "}
          (restore it if it is withdrawn).
        </p>
      )}
      {error instanceof StaffError && error.code === "changed_meanwhile" && (
        <p className="text-note">Someone else changed this record while you were editing. Reload the page to see the new values, then edit again.</p>
      )}

      {warnings.length > 0 && (
        <ul role="note" aria-label="Warnings" className="flex flex-col gap-1 rounded-md border-2 border-foreground bg-verify p-3 text-note">
          {warnings.map((w) => (
            <li key={w}>Warning: {w}</li>
          ))}
        </ul>
      )}

      {preview && <Preview answer={preview} editing={editing} fields={kind.fields} labels={labels} />}
      <WarningList warnings={preview?.warnings} />
      {toAccept.length > 0 && (
        <label className="flex items-center gap-2 text-note">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />I have read the warnings and want to save anyway.
        </label>
      )}

      <div className="sticky bottom-0 flex flex-wrap gap-2 border-t-2 border-border bg-background py-3">
        <Button type="submit" variant={preview ? "outline" : "default"} disabled={busy}>
          {busy && !preview ? "Checking…" : preview ? "Preview again" : "Preview change"}
        </Button>
        <Button type="button" disabled={busy || !preview || (toAccept.length > 0 && !accepted)} onClick={() => void send(false)}>
          {busy && preview ? "Saving…" : "Confirm and save"}
        </Button>
        {!preview && <span className="self-center text-row-meta text-muted-foreground">Nothing is saved until you confirm the preview.</span>}
      </div>
      <p className="text-row-meta text-muted-foreground">Saved values go live at once with a ? until a checker verifies them.</p>
    </form>
  );
}

/** A value as the preview shows it: codes in words, amounts in rupees, linked records by name. */
function Value({ field, value }: { field?: FieldSpec; value: unknown }) {
  const ref = field?.type === "ref" && typeof value === "string" && !field.literals?.includes(value) ? value : undefined;
  const title = useRecordTitle(ref);
  if (value === null || value === undefined || value === "") return <>—</>;
  if (ref) return <>{title ?? "…"}</>;
  if (field?.type === "code" && typeof value === "string") return <>{optionLabel(field, value)}</>;
  if (field?.type === "bool") return <>{value === true || value === "true" ? "Yes" : "No"}</>;
  if (field?.type === "paise" && typeof value === "number") return <>{formatPaise(value, "en")}</>;
  return <>{formText(value)}</>;
}

function Preview({ answer, editing, fields, labels }: { answer: WriteAnswer; editing: boolean; fields: FieldSpec[]; labels: Record<string, string> }) {
  const byKey = new Map(fields.map((f) => [f.key, f]));
  const rows = editing
    ? (answer.changed ?? []).map((c) => ({ key: c.field, before: c.before?.value, after: c.after?.value }))
    : Object.entries(answer.values ?? {}).map(([k, v]) => ({ key: k, before: undefined, after: v.value }));
  return (
    <section aria-label="Preview" className="rounded-md border-2 border-foreground bg-card p-4 text-note">
      <p className="font-bold">Preview: nothing is saved yet. Check each value, then confirm.</p>
      <table className="mt-2 w-full border-collapse text-left">
        <thead className="text-row-meta text-muted-foreground">
          <tr className="border-b-2 border-border">
            <th className="p-2">Field</th>
            {editing && <th className="p-2">Now</th>}
            <th className="p-2">{editing ? "After saving" : "Will be saved as"}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-border align-top">
              <th scope="row" className="p-2 font-bold">
                {labels[r.key] ?? r.key}
              </th>
              {editing && (
                <td className="p-2">
                  <del className="text-muted-foreground">
                    <Value field={byKey.get(r.key)} value={r.before} />
                  </del>
                </td>
              )}
              <td className="p-2">
                <ins className="rounded bg-verify px-1 no-underline">
                  <Value field={byKey.get(r.key)} value={r.after} />
                </ins>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {editing && (answer.unchanged ?? []).length > 0 && <p className="mt-2 text-muted-foreground">Stay the same: {answer.unchanged!.map((k) => labels[k] ?? k).join(", ")}</p>}
      <p className="mt-2 text-row-meta text-muted-foreground">Each saved value shows ? on the public site until a checker verifies it.</p>
    </section>
  );
}
