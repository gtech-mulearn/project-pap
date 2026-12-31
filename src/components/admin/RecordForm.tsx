"use client";

import { CheckIcon, ChevronDownIcon } from "lucide-react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "./Button";
import { formatPaise } from "@/lib/api/format";
import { consoleRoutes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import {
  StaffError,
  formText,
  isoToDmy,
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
import { BIRTH_DATE, BirthDateSource, useBirthDate } from "./BirthDateSource";
import { fieldLabels, splitLabel } from "./catalogue";
import { DataTable } from "./DataTable";
import { FieldInput, groupRupees, optionLabel } from "./FieldInput";
import { fieldApplies } from "./hints";
import { ErrorNote, Labelled, Popup, REASON_MAX, actionBarClass, WarningList, codesToAccept, inputClass, useRecordTitle, withAccepted, type SaveWarning } from "./parts";
import { LeaveGuard } from "./LeaveGuard";
import { EARLIER_SOURCE, PARENT_SOURCE, rememberSource } from "./remember";
import { SourceBox, citeAgain, emptySource, readSource, type SourceState } from "./SourceBox";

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

const isNo = (v: unknown) => v === false || v === "false";

/** A form's text for a stored value: amounts in rupees with Indian grouping, dates day first. */
const asText = (f: FieldSpec, value: unknown) =>
  f.type === "paise" ? groupRupees(paiseToRupees(value)) : f.type === "date" && typeof value === "string" ? isoToDmy(value) : formText(value);

/** Drafts are read straight from the browser's storage; nothing outside this form changes them. */
const noSubscribe = () => () => {};
type Draft = { values: Record<string, string>; reason: string; source?: SourceState };
const readDraft = (raw: string | null): Draft | null => {
  try {
    const d: unknown = raw ? JSON.parse(raw) : null;
    return d && typeof d === "object" && "values" in d && typeof d.values === "object" ? (d as Draft) : null;
  } catch {
    return null;
  }
};

/** At most this many optional fields are shown on a new record before "Show … optional fields". */
const OPTIONAL_SHOWN = 4;

/**
 * Add a record (`record` absent: POST /kinds/{kind}/records, a source required) or correct one (PATCH /records/{id}
 * with only the changed fields and, as `expected`, the claim each changed field showed). Both are previewed with
 * ?check=1 first and saved only on "Confirm and save" (admin notes N17). Added on its `parent`'s page (A33, N50), it
 * goes to POST /records/{parent}/add/{kind}: the server fills the parent field, so it is neither shown nor sent.
 * `onRemove` offers to remove a stored optional value (its own request, asked for in a pop-up by the page); `onCancel`
 * adds a Cancel button. `onAnother` offers "Save and add another" on a new record: the form empties for the next one and
 * keeps the source and the reason.
 * `prefill` and `prefillSource` start a new record with values (and a source ID) already filled in, such as a `next` offer.
 */
export function RecordForm({
  kind,
  record,
  parent,
  prefill = {},
  prefillSource,
  onSaved,
  onRemove,
  onCancel,
  onAnother,
}: {
  kind: KindSpec;
  record?: RecordDetail;
  parent?: { id: string; field: string };
  prefill?: Record<string, unknown>;
  prefillSource?: string;
  onSaved: (id: string, answer: WriteAnswer) => void;
  onRemove?: (key: string) => void;
  onCancel?: () => void;
  onAnother?: (id: string, answer: WriteAnswer) => void;
}) {
  const editing = !!record;
  // A source cites itself: its form has no Source box (admin notes N39, A30).
  const citesItself = kind.kind === "source_record";
  // A correction cannot change the fields that are part of the ID (create_only).
  // A new record must also have every `required_on_create` field (a person's Malayalam name, A2). The parent field is the server's.
  const fields = useMemo(
    () =>
      editing
        ? // A source marked "may not be republished" can never be made republishable again (N39).
          kind.fields.filter((f) => !f.create_only && !(f.key === "publishable" && kind.kind === "source_record" && isNo(record.fields.find((x) => x.key === f.key)?.shown?.value)))
        : kind.fields.filter((f) => f.key !== parent?.field).map((f) => (f.required_on_create ? { ...f, required: true } : f)),
    [kind, editing, parent?.field, record],
  );
  /** The record as someone else saved it meanwhile, once the editor has taken it in (#232): the values this form now corrects. */
  const [newer, setNewer] = useState<RecordDetail | null>(null);
  const current = newer ?? record;
  const shown = useMemo(() => new Map(current?.fields.map((f) => [f.key, f.shown]) ?? []), [current]);
  const labels = useMemo(() => fieldLabels(kind.fields), [kind]);
  const original = useMemo(() => Object.fromEntries(fields.map((f) => [f.key, asText(f, shown.get(f.key)?.value)])), [fields, shown]);

  // A new record starts with any required code that has only one choice (currency_code: INR) already picked.
  // Read once: the form is opened afresh for each record (and `prefill` comes from the page's address).
  const [initial, setInitial] = useState<Record<string, string>>(() =>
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
    prefillSource ? { ...emptySource("existing"), id: prefillSource, idLabel: EARLIER_SOURCE } : emptySource(editing ? "keep" : "link"),
  );
  // Added under a parent, the Source box starts with the source the parent cites (N22), until staff change it.
  const parentRecord = useQuery({
    queryKey: ["staff", "record", parent?.id],
    enabled: !!parent && !prefillSource && !citesItself,
    staleTime: 60_000,
    retry: false,
    queryFn: () => staff<RecordDetail>(recordPath(parent!.id)),
  });
  const parentSource = parentRecord.data?.fields.find((f) => f.shown?.source)?.shown?.source;
  const [sourceTouched, setSourceTouched] = useState(false);
  /** What "Save and add another" carried over: not a change of this form. */
  const [carried, setCarried] = useState<{ reason: string; source: SourceState } | null>(null);
  const activeSource = !sourceTouched && parentSource && !prefillSource ? { ...emptySource("existing"), id: parentSource, idLabel: PARENT_SOURCE } : source;
  const [forceNew, setForceNew] = useState(false);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  /** The record read again after a 409 changed_meanwhile, until the editor chooses whose values to use. */
  const [conflict, setConflict] = useState<RecordDetail | null>(null);
  const [preview, setPreview] = useState<WriteAnswer | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  // The preview's warnings that the save must accept (§29 "Warnings before a save").
  const toAccept = codesToAccept(preview?.warnings);

  // Leaving with unsaved changes asks first (N16).
  const filled = (v: Record<string, string>) => fields.some((f) => (v[f.key] ?? "") !== (initial[f.key] ?? ""));
  // Choosing how to give a source (link, file…) is not a change yet; saying which one is.
  const sourceGiven = sourceTouched && !!(source.id || source.url || source.title || source.publisher || source.team) && JSON.stringify(source) !== JSON.stringify(carried?.source);
  const dirty = reason.trim() !== (carried?.reason ?? "") || filled(values) || sourceGiven;

  // A draft of the values and reason is kept in this browser, one per form (N16): offered back when the form opens again.
  const draftKey = `pap-console-draft:${kind.kind}:${record?.id ?? parent?.id ?? "new"}`;
  const draft = readDraft(useSyncExternalStore(noSubscribe, () => localStorage.getItem(draftKey), () => null));
  const [draftDone, setDraftDone] = useState(false);
  const offerDraft = !draftDone && !dirty && !!draft && (draft.reason.trim() !== "" || !!draft.source || filled(draft.values));
  useEffect(() => {
    if (dirty) localStorage.setItem(draftKey, JSON.stringify({ values, reason, ...(sourceGiven && { source }) }));
  }, [dirty, draftKey, values, reason, sourceGiven, source]);

  /** Leaving a typed field checks it at once (N15) and tidies a valid amount or date. A missing required value waits for the preview. */
  const checkField = (f: FieldSpec) => {
    const raw = values[f.key] ?? "";
    const parsed = parseValue(f, f.type === "paise" ? rupeesToPaise(raw) : raw);
    setProblems((p) => {
      const next = { ...p };
      if (parsed.error) next[f.key] = f.type === "paise" ? "Give the amount in rupees, in figures: 1,20,00,000 or 1200000.50." : parsed.error;
      else delete next[f.key];
      return next;
    });
    if (parsed.error || parsed.value === undefined) return;
    if (f.type === "paise") setValues((v) => ({ ...v, [f.key]: groupRupees(raw) }));
    if (f.type === "date") setValues((v) => ({ ...v, [f.key]: isoToDmy(String(parsed.value)) }));
  };

  /** Picks that fill the next field for you (N21, N22): a new office term's House term (the post's current one) and its start date. */
  const fillFromPick = async (key: string, picked: string) => {
    if (editing || kind.kind !== "office_term" || !picked) return;
    const fillEmpty = (k: string, v: string) => setValues((s) => (s[k] ? s : { ...s, [k]: v }));
    let term = key === "legislature_term_id" ? picked : "";
    if (key === "post_id") {
      const r = await staff<{ options: { id: string; current?: boolean }[] }>(`options/legislature_term?${new URLSearchParams({ for_post: picked, page_size: "5" })}`).catch(() => null);
      term = r?.options.find((o) => o.current)?.id ?? "";
      if (term) fillEmpty("legislature_term_id", term);
    }
    if (!term) return;
    const t = await staff<RecordDetail>(recordPath(term)).catch(() => null);
    const start = t?.fields.find((f) => f.key === "start_on")?.shown?.value;
    if (typeof start === "string") fillEmpty("start_on", isoToDmy(start));
  };

  /** A field that was refused is fresh again once it is changed. */
  const forget = (key: string) => setProblems((p) => Object.fromEntries(Object.entries(p).filter(([k]) => k !== key && k !== "form")));
  const touch = () => {
    setPreview(null);
    setError(null);
    setConflict(null);
  };

  /** The fields someone else changed while this form was open: their value now. */
  const theirs = fields.flatMap((f) => {
    const now = conflict?.fields.find((x) => x.key === f.key)?.shown;
    return conflict && now?.claim_id !== shown.get(f.key)?.claim_id ? [{ field: f, value: now?.value }] : [];
  });
  /** Takes the newer record in. What was typed and the reason stay; `keepTheirs` drops what was typed over their values. */
  const loadNewer = (keepTheirs: boolean) => {
    if (!conflict) return;
    const now = Object.fromEntries(fields.map((f) => [f.key, asText(f, conflict.fields.find((x) => x.key === f.key)?.shown?.value)]));
    const dropped = new Set(keepTheirs ? theirs.map((c) => c.field.key) : []);
    setValues((v) => Object.fromEntries(fields.map((f) => [f.key, !dropped.has(f.key) && (v[f.key] ?? "").trim() !== original[f.key].trim() ? v[f.key] : now[f.key]])));
    setInitial(now);
    setNewer(conflict);
    setProblems({});
    touch();
  };

  const [allFields, setAllFields] = useState(false);
  const changed = (f: FieldSpec) => (values[f.key] ?? "").trim() !== (original[f.key] ?? "").trim();
  // A date of birth is offered only on the edit form of an MP or MLA, or where one is stored already.
  const birthField = kind.kind === "person" ? fields.find((f) => f.key === BIRTH_DATE) : undefined;
  const birthTyped = !!birthField && editing && !!(values[BIRTH_DATE] ?? "").trim() && changed(birthField);
  const birth = useBirthDate(birthField && record?.id, birthTyped);
  const applies = (f: FieldSpec) => (f !== birthField || birth.allowed || !!original[BIRTH_DATE]) && fieldApplies(kind.kind, f.key, values);
  const visible = fields.filter(applies);
  const optional = visible.filter((f) => !f.required);
  /** Optional fields that were filled in or refused at some point: they stay on screen, also while they are emptied to be typed again. */
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const opening = optional.filter((f) => !opened.has(f.key) && ((values[f.key] ?? "") || problems[f.key]));
  if (opening.length) setOpened(new Set([...opened, ...opening.map((f) => f.key)]));
  // A new record asks for what it needs first: a long list of optional fields starts folded, but never one that is or was filled in.
  const folded = editing || allFields || optional.length <= OPTIONAL_SHOWN + 1 ? [] : optional.slice(OPTIONAL_SHOWN).filter((f) => !opened.has(f.key));

  const chooseSource = (s: SourceState) => {
    setSource(s);
    setSourceTouched(true);
    forget("source");
    touch();
  };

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
          found[f.key] = f.required ? "This field is required." : onRemove ? "To take the value off, put it back and press Remove value." : "To take a value off, open the record itself and press Remove value.";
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

    const src = citesItself ? {} : readSource(activeSource);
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

  const send = async (check: boolean, another = false) => {
    const { body, problems: found } = build();
    setProblems(found);
    if (!body) {
      setAllFields(true); // a problem can be on a folded field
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
    setConflict(null);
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
        localStorage.removeItem(draftKey);
        if (!citesItself) rememberSource(activeSource);
        if (another && onAnother) {
          // Looked up before anything is reset: a half-reset form counts as changed and would be kept as a draft.
          const kept = citesItself ? activeSource : { ...(await citeAgain(activeSource)), page: "" };
          setValues(initial);
          setCarried({ reason: reason.trim(), source: kept });
          setSource(kept);
          setSourceTouched(true);
          setForceNew(false);
          setPreview(null);
          onAnother(answer.id, answer);
          requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("fieldset input, fieldset textarea")?.focus());
          return;
        }
        setValues(initial);
        setReason("");
        setSourceTouched(false);
        onSaved(answer.id, answer);
      }
    } catch (err) {
      setPreview(null);
      setError(err);
      if (editing && err instanceof StaffError && err.code === "changed_meanwhile") setConflict(await staff<RecordDetail>(recordPath(record.id)).catch(() => null));
      // The refusal is told above the buttons: bring it into view, once a conflict's choices are there too.
      requestAnimationFrame(() => formRef.current?.querySelector("[role='alert']")?.scrollIntoView({ block: "center" }));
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
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void send(true);
      }}
    >
      <LeaveGuard dirty={dirty} />
      {offerDraft && (
        <div role="status" className="flex flex-wrap items-center gap-2 rounded-sm bg-secondary px-4 py-3 text-note">
          <span className="mr-auto">
            <strong>You have an unsaved draft of this form.</strong>
          </span>
          <Button size="sm" type="button" onClick={() => {
              setValues({ ...initial, ...draft!.values });
              setReason(draft!.reason);
              if (draft!.source) {
                setSource({ ...emptySource("link"), ...draft!.source });
                setSourceTouched(true);
              }
              setDraftDone(true);
              touch();
            }}>
            Continue it
          </Button>
          <Button size="sm" type="button" variant="ghost" onClick={() => (localStorage.removeItem(draftKey), setDraftDone(true))}>
            Discard
          </Button>
        </div>
      )}
      {[
        { title: "Required", list: visible.filter((f) => f.required), folded: 0 },
        { title: "Optional", list: optional.filter((f) => !folded.includes(f)), folded: folded.length },
      ].map(
        (group) =>
          group.list.length > 0 && (
            <fieldset key={group.title} className="flex flex-col gap-3">
              <legend className="mb-3 text-panel-title">{group.title}</legend>
              <div className="grid gap-4 md:grid-cols-2">
                {group.list.map((f) => (
                  <div key={f.key} className="relative min-w-0">
                  <FieldInput
                    kind={kind.kind}
                    idPrefix={editing ? "edit" : "new"}
                    field={f}
                    value={values[f.key] ?? ""}
                    // The parent's link counts as filled in, so choices that depend on it narrow (a contest's seats).
                    values={parent ? { ...values, [parent.field]: parent.id } : values}
                    error={problems[f.key]}
                    onBlur={() => checkField(f)}
                    onChange={(v) => {
                      setValues((s) => ({ ...s, [f.key]: v }));
                      forget(f.key);
                      touch();
                      if (f.type === "ref") void fillFromPick(f.key, v);
                    }}
                  />
                  {onRemove && !f.required && shown.get(f.key) && (
                    <Button size="sm" type="button" variant="ghost" className="absolute -top-1 -right-3 font-normal text-muted-foreground" disabled={dirty} title={dirty ? "Save or cancel your other changes first" : undefined} aria-label={`Remove the value of ${f.label}`} onClick={() => onRemove(f.key)}>
                      Remove value
                    </Button>
                  )}
                  </div>
                ))}
              </div>
              {group.folded > 0 && (
                <Button type="button" variant="outline" className="self-start" onClick={() => setAllFields(true)}>
                  Show {group.folded} more optional {group.folded === 1 ? "field" : "fields"}
                  <ChevronDownIcon aria-hidden className="size-4" />
                </Button>
              )}
            </fieldset>
          ),
      )}

      {birthTyped && birth.allowed && (
        <BirthDateSource
          affidavits={birth.affidavits}
          failed={birth.failed}
          source={activeSource}
          others={visible.filter((f) => f !== birthField && changed(f)).map((f) => f.label)}
          onPick={(s) => {
            chooseSource(s);
            forget(BIRTH_DATE);
          }}
        />
      )}

      {!citesItself && (
        <SourceBox
          value={activeSource}
          kind={kind}
          editing={editing}
          reason={reason}
          problem={problems.source}
          onChange={chooseSource}
        />
      )}

      <Labelled id="reason" label={editing ? "Why are you changing it? (required)" : "Why are you adding it? (required)"} hint="Kept in the record's history." error={problems.reason}>
        <textarea
          id="reason"
          className={cn(inputClass, "h-20 py-2")}
          maxLength={REASON_MAX}
          rows={2}
          placeholder={editing ? "Spelling corrected to match the Assembly's member page" : "Added from the 2026 results sheet of the Kerala Legislative Assembly"}
          value={reason}
          aria-invalid={!!problems.reason}
          onChange={(e) => (setReason(e.target.value), forget("reason"), touch())}
        />
      </Labelled>

      {problems.form && <p className="text-note text-destructive">{problems.form}</p>}
      {conflict ? (
        <div role="alert" className="flex flex-col gap-2 rounded-sm border border-l-4 border-destructive bg-card p-3 text-note">
          {theirs.length === 0 && <p className="font-bold">Somebody changed this record while you were editing.</p>}
          {theirs.map(({ field, value }) => (
            <p key={field.key} className="font-bold [overflow-wrap:anywhere]">
              Somebody changed {field.label} from “<Value field={field} value={shown.get(field.key)?.value} />” to “<Value field={field} value={value} />” while you were editing.
            </p>
          ))}
          <p>Nothing was saved. Your other changes and your reason stay in the form.</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={() => loadNewer(false)}>
              {theirs.length === 0 ? "Load the new values" : "Use mine"}
            </Button>
            {theirs.length > 0 && (
              <Button type="button" size="sm" variant="outline" onClick={() => loadNewer(true)}>
                Keep theirs
              </Button>
            )}
          </div>
        </div>
      ) : (
        <ErrorNote error={error} labels={labels} />
      )}
      {duplicate && (
        <label className="flex cursor-pointer items-center gap-2 text-note">
          <input type="checkbox" className="size-4 shrink-0 accent-foreground" checked={forceNew} onChange={(e) => (setForceNew(e.target.checked), touch())} />
          It really is a different record: add it anyway.
        </label>
      )}
      {exists && (
        <p className="text-note">
          <Link className="underline" href={consoleRoutes.record(exists)}>
            Open the existing record
          </Link>{" "}
          (restore it if it is withdrawn).
        </p>
      )}
      {!conflict && !busy && error instanceof StaffError && error.code === "changed_meanwhile" && (
        <p className="text-note">Someone else changed this record while you were editing. Reload the page to see the new values, then edit again.</p>
      )}

      <div className={actionBarClass}>
        <Button type="submit" disabled={busy}>
          {busy && !preview ? "Checking…" : "Preview"}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
        )}
        {Object.keys(problems).length > 0 ? (
          <span role="status" className="text-note text-destructive">
            {Object.keys(problems).length === 1 ? "1 thing" : `${Object.keys(problems).length} things`} to fix above.
          </span>
        ) : (
          <span className="text-row-meta text-muted-foreground">Nothing is saved until you confirm the preview.</span>
        )}
      </div>

      {preview && (
        <Popup
          title={editing ? "Save this correction?" : `Add this ${splitLabel(kind.label).name.toLowerCase()}?`}
          description="Nothing is saved yet. Check each value, then confirm."
          busy={busy}
          onClose={() => setPreview(null)}
        >
          <Preview answer={preview} editing={editing} fields={kind.fields} labels={labels} />
          {warnings.length > 0 && (
            <ul role="note" aria-label="Warnings" className="flex flex-col gap-1 notice-warn p-3 text-note">
              {warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
          <WarningList warnings={preview.warnings} />
          {toAccept.length > 0 && (
            <label className="flex cursor-pointer items-center gap-2 text-note">
              <input type="checkbox" className="size-4 shrink-0 accent-foreground" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />I have read the warnings and want to save anyway.
            </label>
          )}
          <p className="text-row-meta text-muted-foreground">Saved values go live at once with a ? until a checker verifies them.</p>
          <div className="flex flex-wrap justify-end gap-3">
            <Button type="button" variant="outline" disabled={busy} onClick={() => setPreview(null)}>
              Back to the form
            </Button>
            {!editing && onAnother && (
              <Button type="button" variant="outline" disabled={busy || (toAccept.length > 0 && !accepted)} onClick={() => void send(false, true)}>
                Save and add another
              </Button>
            )}
            <Button type="button" disabled={busy || (toAccept.length > 0 && !accepted)} onClick={() => void send(false)}>
              <CheckIcon aria-hidden className="size-4" />
              {busy ? "Saving…" : "Confirm and save"}
            </Button>
          </div>
        </Popup>
      )}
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
  return <>{field?.type === "date" ? isoToDmy(formText(value)) : formText(value)}</>;
}

function Preview({ answer, editing, fields, labels }: { answer: WriteAnswer; editing: boolean; fields: FieldSpec[]; labels: Record<string, string> }) {
  const byKey = new Map(fields.map((f) => [f.key, f]));
  const rows = editing
    ? (answer.changed ?? []).map((c) => ({ key: c.field, before: c.before?.value, after: c.after?.value }))
    : Object.entries(answer.values ?? {}).map(([k, v]) => ({ key: k, before: undefined, after: v.value }));
  return (
    <section aria-label="Preview" className="text-note">
      <DataTable>
        <thead>
          <tr>
            <th>Field</th>
            {editing && <th>Now</th>}
            <th>{editing ? "After saving" : "Will be saved as"}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="align-top [overflow-wrap:anywhere]">
              <th scope="row" className="font-bold">
                {labels[r.key] ?? r.key}
              </th>
              {editing && (
                <td>
                  <del className="text-muted-foreground">
                    <Value field={byKey.get(r.key)} value={r.before} />
                  </del>
                </td>
              )}
              <td>
                <ins className="rounded bg-verify px-1 no-underline">
                  <Value field={byKey.get(r.key)} value={r.after} />
                </ins>
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>
      {editing && (answer.unchanged ?? []).length > 0 && <p className="mt-2 text-row-meta text-muted-foreground">Stay the same: {answer.unchanged!.map((k) => labels[k] ?? k).join(", ")}</p>}
    </section>
  );
}
