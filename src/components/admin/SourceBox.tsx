"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { staff, type SourceInput } from "@/lib/staff/client";
import { codeLabel } from "./catalogue";
import { ErrorNote, Labelled, inputClass, searchRecords, useKinds } from "./parts";
import { SearchSelect } from "./SearchSelect";

export type SourceMode = "keep" | "link" | "existing" | "upload";

export type SourceState = {
  mode: SourceMode;
  url: string;
  title: string;
  publisher: string;
  document_on: string;
  record_type: string;
  /** "yes": may be republished; "no": link only. */
  republish: "yes" | "no";
  /** The page of the document the value is on. */
  page: string;
  id: string;
  idLabel: string;
};

export const emptySource = (mode: SourceMode): SourceState => ({
  mode,
  url: "",
  title: "",
  publisher: "",
  document_on: "",
  record_type: "",
  republish: "yes",
  page: "",
  id: "",
  idLabel: "",
});

/** The write's `source`, or the problem to show. Mode "keep" sends none (a correction keeps its value's source). */
export function readSource(s: SourceState): { source?: SourceInput; error?: string } {
  const page = s.page.trim();
  if (page && !/^[1-9]\d{0,4}$/.test(page)) return { error: "The page is a whole number, such as 12." };
  const withPage = page ? { page: Number(page) } : {};
  if (s.mode === "keep") return {};
  if (s.mode === "existing" || s.mode === "upload") {
    if (!s.id) return { error: s.mode === "upload" ? "Upload the file first, then preview." : "Search for the source by its title, publisher or link, and pick it." };
    return { source: { id: s.id, ...withPage } };
  }
  const url = s.url.trim();
  if (!/^https?:\/\/\S+$/.test(url)) return { error: "Give the document's web link, starting with https://." };
  if (!s.title.trim() || !s.publisher.trim()) return { error: "Give the document's title and who published it." };
  if (s.document_on && !/^\d{4}-\d{2}-\d{2}$/.test(s.document_on)) return { error: "Pick a real date for the document." };
  return {
    source: {
      url,
      title: s.title.trim(),
      publisher: s.publisher.trim(),
      ...(s.document_on && { document_on: s.document_on }),
      ...(s.record_type && { record_type: s.record_type }),
      ...(s.republish === "no" && { link_only: true }),
      ...withPage,
    },
  };
}

const MODES: { mode: SourceMode; label: string }[] = [
  { mode: "keep", label: "Keep the source of the value it corrects" },
  { mode: "link", label: "A web link" },
  { mode: "existing", label: "A source already in PAP" },
  { mode: "upload", label: "Upload a file" },
];

/**
 * The Source box on every add and correct form (admin notes N3, N4, N45, N46). A web link creates the source with
 * the write; an existing source is picked by its title, publisher or link (never an ID typed); a file is stored once
 * by its contents (POST /documents) and then cited like an existing source. Title in Malayalam, official number and
 * page count for a web link wait on admin notes A30; the picker shows "title · link" until A3 adds the other columns.
 */
export function SourceBox({
  value,
  onChange,
  editing,
  reason,
  problem,
}: {
  value: SourceState;
  onChange: (next: SourceState) => void;
  editing: boolean;
  /** The form's reason, stored with an uploaded file. */
  reason: string;
  problem?: string;
}) {
  const kinds = useKinds();
  const types = kinds.data?.find((k) => k.kind === "source_record")?.fields.find((f) => f.key === "record_type_code")?.codes ?? [];
  const set = (patch: Partial<SourceState>) => onChange({ ...value, ...patch });

  return (
    <fieldset className="flex flex-col gap-3 rounded-md border-2 border-border p-4">
      <legend className="px-1 text-row-title font-bold">Source {editing ? "(optional for a correction)" : "(required)"}</legend>
      <p className="text-row-meta text-muted-foreground">The document this value comes from. Every value cites one.</p>
      <div className="flex flex-wrap gap-4 text-note">
        {MODES.filter((m) => editing || m.mode !== "keep").map((m) => (
          <label key={m.mode} className="flex items-center gap-2">
            <input type="radio" name="source-mode" checked={value.mode === m.mode} onChange={() => set({ mode: m.mode, id: "", idLabel: "" })} />
            {m.label}
          </label>
        ))}
      </div>

      {value.mode === "link" && (
        <div className="grid gap-3 md:grid-cols-2">
          <Labelled id="source-url" label={<>Link <Req /></>} hint="The web address of the document.">
            <input id="source-url" type="url" className={inputClass} placeholder="https://www.niyamasabha.org/codes/members/m587.htm" value={value.url} onChange={(e) => set({ url: e.target.value })} />
          </Labelled>
          <Labelled id="source-title" label={<>Title <Req /></>} hint="The document's name, as its page shows it.">
            <input id="source-title" className={inputClass} placeholder="Members of the 15th Kerala Legislative Assembly" value={value.title} onChange={(e) => set({ title: e.target.value })} />
          </Labelled>
          <Labelled id="source-publisher" label={<>Published by <Req /></>} hint="Who published it: the office, not a person.">
            <input id="source-publisher" className={inputClass} placeholder="Kerala Legislative Assembly Secretariat" value={value.publisher} onChange={(e) => set({ publisher: e.target.value })} />
          </Labelled>
          <Labelled id="source-date" label="Dated" hint="The date printed on the document, not today's date.">
            <input id="source-date" type="date" className={inputClass} value={value.document_on} onChange={(e) => set({ document_on: e.target.value })} />
          </Labelled>
          {types.length > 0 && (
            <Labelled id="source-type" label="Type" hint="Web page when left empty.">
              <SearchSelect id="source-type" value={value.record_type} onChange={(v) => set({ record_type: v })} options={types.map((c) => ({ value: c, label: codeLabel(c) }))} />
            </Labelled>
          )}
          <Labelled id="source-republish" label="May be republished" hint="Choose No when the document's terms do not allow copying: only the link is kept, and the values citing it are not shown publicly.">
            <select id="source-republish" className={inputClass} value={value.republish} onChange={(e) => set({ republish: e.target.value as "yes" | "no" })}>
              <option value="yes">Yes</option>
              <option value="no">No, link only</option>
            </select>
          </Labelled>
        </div>
      )}

      {value.mode === "existing" && <ExistingSource value={value} set={set} />}
      {value.mode === "upload" && <UploadSource value={value} set={set} reason={reason} types={types} />}

      {value.mode !== "keep" && (
        <Labelled id="source-page" label="Page" hint="Optional: the page of the document the value is on.">
          <input id="source-page" inputMode="numeric" className={cn(inputClass, "w-32")} placeholder="12" value={value.page} onChange={(e) => set({ page: e.target.value })} />
        </Labelled>
      )}
      {value.mode === "link" && value.republish === "no" && (
        <p className="text-note" role="note">
          Warning: a link-only source is never published, so the values citing it stay hidden on the public site, and it cannot be made republishable later.
        </p>
      )}
      {problem && <p className="text-row-meta text-destructive">{problem}</p>}
    </fieldset>
  );
}

const Req = () => <span className="text-row-meta font-normal text-destructive">Required</span>;

function ExistingSource({ value, set }: { value: SourceState; set: (p: Partial<SourceState>) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <Labelled id="source-pick" label={<>Source <Req /></>} hint="Type part of its title or link (2 or more letters) and pick it.">
        <SearchSelect
          id="source-pick"
          value={value.id}
          selectedLabel={value.idLabel}
          onChange={(id, o) => set({ id, idLabel: o?.label ?? "" })}
          searchKey="source_record"
          placeholder="Members of the 15th Kerala Legislative Assembly"
          search={(q) => searchRecords(["source_record"], q, () => "Source")}
        />
      </Labelled>
      {value.id && (
        <Link className="self-start text-note underline" href={`/admin/record?id=${encodeURIComponent(value.id)}`} target="_blank">
          View source (opens in a new tab)
        </Link>
      )}
    </div>
  );
}

/** POST /documents: checked first (?check=1), then stored; the same file sent twice gives the source already kept. */
function UploadSource({ value, set, reason, types }: { value: SourceState; set: (p: Partial<SourceState>) => void; reason: string; types: string[] }) {
  const [file, setFile] = useState<File | null>(null);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [problem, setProblem] = useState<string | null>(null);

  if (value.id) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-md border-2 border-border bg-card p-3 text-note">
        <span>
          Stored as a source: <strong>{value.idLabel}</strong>
        </span>
        <Link className="underline" href={`/admin/record?id=${encodeURIComponent(value.id)}`} target="_blank">
          View source
        </Link>
      </div>
    );
  }

  const send = async (check: boolean) => {
    if (!file) return setProblem("Choose the file.");
    if (!value.title.trim() || !value.publisher.trim()) return setProblem("Give the document's title and who published it.");
    if (!reason.trim()) return setProblem("Give the reason for the change first (below): it is stored with the file.");
    setProblem(null);
    const form = new FormData();
    form.append("file", file);
    form.append("title", value.title.trim());
    form.append("publisher", value.publisher.trim());
    form.append("reason", reason.trim());
    if (value.document_on) form.append("document_on", value.document_on);
    if (value.record_type) form.append("record_type", value.record_type);
    if (value.republish === "no") form.append("link_only", "true");
    setBusy(true);
    setError(null);
    try {
      const answer = await staff<{ id: string; hash12?: string; created?: boolean }>("documents", { method: "POST", body: form, check });
      if (check) setChecked(true);
      else set({ id: answer.hash12 ?? answer.id, idLabel: answer.created === false ? `${value.title.trim()} (this file was already in PAP)` : value.title.trim() });
    } catch (e) {
      setChecked(false);
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Labelled id="source-file" label={<>File <Req /></>} hint="A PDF or image of the document. The same file is stored only once.">
        <input id="source-file" type="file" accept="application/pdf,image/*" className="text-note" onChange={(e) => (setFile(e.target.files?.[0] ?? null), setChecked(false))} />
      </Labelled>
      <Labelled id="source-up-title" label={<>Title <Req /></>}>
        <input id="source-up-title" className={inputClass} placeholder="G.O. sanctioning the Vyttila–Petta road work" value={value.title} onChange={(e) => (set({ title: e.target.value }), setChecked(false))} />
      </Labelled>
      <Labelled id="source-up-publisher" label={<>Published by <Req /></>}>
        <input id="source-up-publisher" className={inputClass} placeholder="Local Self Government Department" value={value.publisher} onChange={(e) => (set({ publisher: e.target.value }), setChecked(false))} />
      </Labelled>
      <Labelled id="source-up-date" label="Dated" hint="The date printed on the document.">
        <input id="source-up-date" type="date" className={inputClass} value={value.document_on} onChange={(e) => set({ document_on: e.target.value })} />
      </Labelled>
      {types.length > 0 && (
        <Labelled id="source-up-type" label="Type">
          <SearchSelect id="source-up-type" value={value.record_type} onChange={(v) => set({ record_type: v })} options={types.map((c) => ({ value: c, label: codeLabel(c) }))} />
        </Labelled>
      )}
      <div className="flex flex-col gap-2 md:col-span-2">
        {problem && <p className="text-row-meta text-destructive">{problem}</p>}
        <ErrorNote error={error} />
        {checked && <p className="text-note">The file was checked. Storing it adds it to PAP as a source document, even if you then cancel this form.</p>}
        <div className="flex gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={() => void send(true)}>
            {busy && !checked ? "Checking…" : "Check file"}
          </Button>
          <Button type="button" disabled={busy || !checked} onClick={() => void send(false)}>
            {busy && checked ? "Storing…" : "Store file as the source"}
          </Button>
        </div>
      </div>
    </div>
  );
}
