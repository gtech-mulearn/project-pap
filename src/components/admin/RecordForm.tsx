"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import {
  StaffError,
  formText,
  parseValue,
  recordPath,
  staff,
  type KindSpec,
  type RecordDetail,
  type SourceInput,
} from "@/lib/staff/client";
import { fieldLabels } from "./catalogue";
import { FieldInput } from "./FieldInput";
import { ErrorNote, Labelled, REASON_MAX, inputClass } from "./parts";

type Change = { field: string; before: { value: unknown } | null; after: { value: unknown } | null };
/** A write's answer (§29): `changed`/`unchanged` for a correction, `id`/`values` for a new record. */
type WriteAnswer = { check: boolean; saved: boolean; id: string; changed?: Change[]; unchanged?: string[]; values?: Record<string, { value: unknown }> };

type SourceMode = "none" | "existing" | "link";

/**
 * Add a record (`record` absent: POST /kinds/{kind}/records, a source required) or correct one (PATCH /records/{id}
 * with only the changed fields and, as `expected`, the claim each changed field showed). Both are previewed with
 * ?check=1 first (§9 "Always preview writes"): the server runs the whole change and saves nothing; Save sends it.
 */
export function RecordForm({ kind, record, onSaved }: { kind: KindSpec; record?: RecordDetail; onSaved: (id: string) => void }) {
  const editing = !!record;
  // A correction cannot change the fields that are part of the ID (create_only).
  const fields = useMemo(() => (editing ? kind.fields.filter((f) => !f.create_only) : kind.fields), [kind, editing]);
  const shown = useMemo(() => new Map(record?.fields.map((f) => [f.key, f.shown]) ?? []), [record]);
  const labels = useMemo(() => fieldLabels(kind.fields), [kind]);
  const original = useMemo(() => Object.fromEntries(fields.map((f) => [f.key, formText(shown.get(f.key)?.value)])), [fields, shown]);

  // A new record starts with any required code that has only one choice (currency_code: INR) already picked.
  const [values, setValues] = useState<Record<string, string>>(() =>
    editing ? original : Object.fromEntries(fields.map((f) => [f.key, f.type === "code" && f.required && f.codes?.length === 1 ? f.codes[0] : ""])),
  );
  const [reason, setReason] = useState("");
  const [sourceMode, setSourceMode] = useState<SourceMode>(editing ? "none" : "link");
  const [source, setSource] = useState({ id: "", url: "", title: "", publisher: "", document_on: "" });
  const [forceNew, setForceNew] = useState(false);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const [preview, setPreview] = useState<WriteAnswer | null>(null);
  const [busy, setBusy] = useState(false);

  const touch = () => {
    setPreview(null);
    setError(null);
  };

  /** The request body, or the problems found before sending. */
  const build = (): { body?: Record<string, unknown>; problems: Record<string, string> } => {
    const found: Record<string, string> = {};
    const out: Record<string, unknown> = {};
    const expected: Record<string, string> = {};
    for (const f of fields) {
      const raw = values[f.key] ?? "";
      // A correction sends only what changed (a stored value is never re-checked here).
      if (editing && raw.trim() === original[f.key].trim()) continue;
      const parsed = parseValue(f, raw);
      if (parsed.error) found[f.key] = parsed.error;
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
    if (editing && Object.keys(out).length === 0 && Object.keys(found).length === 0) found.form = "Nothing changed.";

    let src: SourceInput | undefined;
    if (sourceMode === "existing") {
      if (!source.id.trim()) found.source = "Give the source's ID (12 characters, or its public ID).";
      else src = { id: source.id.trim() };
    } else if (sourceMode === "link") {
      const url = source.url.trim();
      if (!/^https?:\/\/\S+$/.test(url)) found.source = "Give the document's web link (http:// or https://).";
      else if (!source.title.trim() || !source.publisher.trim()) found.source = "Give the document's title and who issued it.";
      else if (source.document_on && !/^\d{4}-\d{2}-\d{2}$/.test(source.document_on)) found.source = "Use YYYY-MM-DD for the document date.";
      else
        src = {
          url,
          title: source.title.trim(),
          publisher: source.publisher.trim(),
          ...(source.document_on ? { document_on: source.document_on } : {}),
        };
    } else if (!editing) found.source = "A new record needs a source.";

    if (Object.keys(found).length) return { problems: found };
    return {
      problems: {},
      body: {
        values: out,
        reason: why,
        ...(src ? { source: src } : {}),
        ...(editing ? { expected } : forceNew ? { force_new: true } : {}),
      },
    };
  };

  const send = async (check: boolean) => {
    const { body, problems: found } = build();
    setProblems(found);
    if (!body) return;
    setBusy(true);
    setError(null);
    try {
      const path = editing ? recordPath(record.id) : `kinds/${encodeURIComponent(kind.kind)}/records`;
      const answer = await staff<WriteAnswer>(path, { method: editing ? "PATCH" : "POST", body, check });
      if (check) setPreview(answer);
      else onSaved(answer.id);
    } catch (err) {
      setPreview(null);
      setError(err);
      if (err instanceof StaffError) setProblems((p) => ({ ...p, ...err.fieldErrors }));
    } finally {
      setBusy(false);
    }
  };

  const duplicate = error instanceof StaffError && error.code === "possible_duplicate";
  const exists = error instanceof StaffError && error.code === "exists" ? String(error.details?.id ?? "") : "";

  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void send(true);
      }}
    >
      {[
        { title: "Required", list: fields.filter((f) => f.required) },
        { title: "Optional", list: fields.filter((f) => !f.required) },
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
                    idPrefix={editing ? "edit" : "new"}
                    field={f}
                    value={values[f.key] ?? ""}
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

      <fieldset className="flex flex-col gap-3 rounded-md border-2 border-border p-4">
        <legend className="px-1 text-row-title font-bold">Source {editing ? "(optional for a correction)" : "(required)"}</legend>
        <div className="flex flex-wrap gap-4 text-note">
          {(editing ? (["none", "existing", "link"] as const) : (["link", "existing"] as const)).map((m) => (
            <label key={m} className="flex items-center gap-2">
              <input
                type="radio"
                name="source-mode"
                checked={sourceMode === m}
                onChange={() => {
                  setSourceMode(m);
                  touch();
                }}
              />
              {m === "none" ? "Keep the source of the value it corrects" : m === "existing" ? "A source already in PAP" : "A web link"}
            </label>
          ))}
        </div>
        {sourceMode === "existing" && (
          <Labelled id="source-id" label="Source ID" hint="The 12-character ID (as on /source/…), a public ID or a UUID.">
            <input id="source-id" className={inputClass} value={source.id} onChange={(e) => (setSource({ ...source, id: e.target.value }), touch())} />
          </Labelled>
        )}
        {sourceMode === "link" && (
          <div className="grid gap-3 md:grid-cols-2">
            {(
              [
                ["url", "Link (required)"],
                ["title", "Title (required)"],
                ["publisher", "Issued by (required)"],
                ["document_on", "Document date"],
              ] as const
            ).map(([k, label]) => (
              <Labelled key={k} id={`source-${k}`} label={label}>
                <input
                  id={`source-${k}`}
                  type={k === "document_on" ? "date" : k === "url" ? "url" : "text"}
                  className={inputClass}
                  value={source[k]}
                  onChange={(e) => (setSource({ ...source, [k]: e.target.value }), touch())}
                />
              </Labelled>
            ))}
          </div>
        )}
        {problems.source && <p className="text-row-meta text-destructive">{problems.source}</p>}
      </fieldset>

      <Labelled id="reason" label="Reason (required)" hint="Stored with the change and shown in the record's history." error={problems.reason}>
        <textarea
          id="reason"
          className={cn(inputClass, "h-20 py-2")}
          maxLength={REASON_MAX}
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
        <p className="text-note">Someone changed this record since you opened it. Reload the page to see the new values, then edit again.</p>
      )}

      {preview && <Preview answer={preview} editing={editing} labels={labels} />}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant={preview ? "outline" : "default"} disabled={busy}>
          {busy && !preview ? "Checking…" : "Preview change"}
        </Button>
        <Button type="button" disabled={busy || !preview} onClick={() => void send(false)}>
          {busy && preview ? "Saving…" : editing ? "Save correction" : "Add record"}
        </Button>
      </div>
      <p className="text-row-meta text-muted-foreground">Saved values go live at once with a ? until a checker verifies them.</p>
    </form>
  );
}

function Preview({ answer, editing, labels }: { answer: WriteAnswer; editing: boolean; labels: Record<string, string> }) {
  return (
    <section aria-label="Preview" className="rounded-md border-2 border-foreground bg-card p-4 text-note">
      <p className="font-bold">Preview: nothing is saved yet.</p>
      {editing ? (
        <>
          <ul className="mt-2 flex flex-col gap-1">
            {(answer.changed ?? []).map((c) => (
              <li key={c.field}>
                <strong>{labels[c.field] ?? c.field}</strong>: {formText(c.before?.value) || "—"} → <strong>{formText(c.after?.value) || "—"}</strong>
              </li>
            ))}
          </ul>
          {(answer.unchanged ?? []).length > 0 && <p className="mt-1 text-muted-foreground">Already so: {answer.unchanged!.map((k) => labels[k] ?? k).join(", ")}</p>}
        </>
      ) : (
        <>
          <p className="mt-1">
            New record ID: <code>{answer.id}</code>
          </p>
          <ul className="mt-1 flex flex-col gap-1">
            {Object.entries(answer.values ?? {}).map(([k, v]) => (
              <li key={k}>
                <strong>{labels[k] ?? k}</strong>: {formText(v.value)}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
