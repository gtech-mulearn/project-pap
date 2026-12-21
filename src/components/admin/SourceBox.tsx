"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { parseValue, staff, type SourceInput } from "@/lib/staff/client";
import { optionLabel } from "./FieldInput";
import { ErrorNote, Labelled, inputClass, searchRecords, useKinds } from "./parts";
import { SearchSelect } from "./SearchSelect";

export type SourceMode = "keep" | "link" | "existing" | "upload" | "collector";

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
  /** A web link or file's optional details (A30). */
  title_ml: string;
  official_reference: string;
  page_count: string;
  /** Collected by our team without an official document (A34). */
  team: string;
  collected_on: string;
  method: string;
  note: string;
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
  title_ml: "",
  official_reference: "",
  page_count: "",
  team: "",
  collected_on: "",
  method: "",
  note: "",
});

/** A link or file's optional details (title in Malayalam, official number, page count), or the problem to show. */
function details(s: SourceState): { extra?: { title_ml?: string; official_reference?: string; page_count?: number }; error?: string } {
  const ml = parseValue({ key: "title_ml", type: "text", language: "ml", label: "", required: false }, s.title_ml);
  if (ml.error) return { error: `Title in Malayalam: ${ml.error}` };
  const pages = s.page_count.trim();
  if (pages && !/^[1-9]\d{0,4}$/.test(pages)) return { error: "The number of pages is a whole number from 1, such as 24." };
  const ref = s.official_reference.trim();
  return { extra: { ...(ml.value ? { title_ml: ml.value as string } : {}), ...(ref && { official_reference: ref }), ...(pages && { page_count: Number(pages) }) } };
}

/** POST /documents (§33): at most 10 MB, and these types (the server reads the bytes and has the last word). */
const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const DOCUMENT_TYPES = ".pdf,.jpg,.jpeg,.png,.webp,.docx,.xlsx,.pptx,.odt,.ods,.odp,.csv,.txt";

/** The write's `source`, or the problem to show. Mode "keep" sends none (a correction keeps its value's source). */
export function readSource(s: SourceState): { source?: SourceInput; error?: string } {
  const page = s.page.trim();
  if (page && !/^[1-9]\d{0,4}$/.test(page)) return { error: "The page is a whole number, such as 12." };
  const withPage = page ? { page: Number(page) } : {};
  if (s.mode === "keep") return {};
  if (s.mode === "collector") {
    if (!s.team.trim() || !s.collected_on || !s.method) return { error: "Give the team's name, the date it was collected and how." };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.collected_on) || s.collected_on > new Date().toISOString().slice(0, 10)) return { error: "Pick the date it was collected: not a future date." };
    const note = s.note.trim();
    return { source: { collector: { team: s.team.trim(), collected_on: s.collected_on, method: s.method, ...(note && { note }) } } };
  }
  if (s.mode === "existing" || s.mode === "upload") {
    if (!s.id) return { error: s.mode === "upload" ? "Upload the file first, then preview." : "Search for the source by its title, publisher or link, and pick it." };
    return { source: { id: s.id, ...withPage } };
  }
  const url = s.url.trim();
  if (!/^https:\/\/\S+$/.test(url)) return { error: "Give the document's web link, starting with https://." };
  if (!s.title.trim() || !s.publisher.trim()) return { error: "Give the document's title and who published it." };
  if (s.document_on && !/^\d{4}-\d{2}-\d{2}$/.test(s.document_on)) return { error: "Pick a real date for the document." };
  const more = details(s);
  if (more.error) return { error: more.error };
  return {
    source: {
      url,
      title: s.title.trim(),
      publisher: s.publisher.trim(),
      ...(s.document_on && { document_on: s.document_on }),
      ...(s.record_type && { record_type: s.record_type }),
      ...(s.republish === "no" && { link_only: true }),
      ...more.extra,
      ...withPage,
    },
  };
}

const MODES: { mode: SourceMode; label: string }[] = [
  { mode: "keep", label: "Keep the source of the value it corrects" },
  { mode: "link", label: "A web link" },
  { mode: "existing", label: "A source already in PAP" },
  { mode: "upload", label: "Upload a file" },
  { mode: "collector", label: "Collected by our team (no official document)" },
];

/**
 * The Source box on every add and correct form (admin notes N3, N4, N45, N46). A web link creates the source with
 * the write; an existing source is picked by its title, publisher or link (never an ID typed); a file is stored once
 * by its contents (POST /documents) and then cited like an existing source. A value our team collected without any
 * document cites the team, date and method instead (A34).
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
  const typeField = kinds.data?.find((k) => k.kind === "source_record")?.fields.find((f) => f.key === "record_type_code");
  const types = (typeField?.codes ?? []).map((c) => ({ value: c, label: optionLabel(typeField, c) }));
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
              <SearchSelect id="source-type" value={value.record_type} onChange={(v) => set({ record_type: v })} options={types} />
            </Labelled>
          )}
          <Labelled id="source-republish" label="May be republished" hint="Choose No when the document's terms do not allow copying: only the link is kept, and the values citing it are not shown publicly.">
            <select id="source-republish" className={inputClass} value={value.republish} onChange={(e) => set({ republish: e.target.value as "yes" | "no" })}>
              <option value="yes">Yes</option>
              <option value="no">No, link only</option>
            </select>
          </Labelled>
          <Details id="source" value={value} set={set} />
        </div>
      )}

      {value.mode === "existing" && <ExistingSource value={value} set={set} />}
      {value.mode === "upload" && <UploadSource value={value} set={set} reason={reason} types={types} />}
      {value.mode === "collector" && <CollectorSource value={value} set={set} />}

      {value.mode !== "keep" && value.mode !== "collector" && (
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

/** The optional details a web link or a file takes (A30, POST /documents). */
function Details({ id, value, set }: { id: string; value: SourceState; set: (p: Partial<SourceState>) => void }) {
  return (
    <>
      <Labelled id={`${id}-title-ml`} label="Title in Malayalam" hint="Optional. In Malayalam script.">
        <input id={`${id}-title-ml`} lang="ml" className={inputClass} placeholder="പതിനഞ്ചാം കേരള നിയമസഭയിലെ അംഗങ്ങൾ" value={value.title_ml} onChange={(e) => set({ title_ml: e.target.value })} />
      </Labelled>
      <Labelled id={`${id}-reference`} label="Official number" hint="Optional. The document's own number, such as a G.O. number.">
        <input id={`${id}-reference`} className={inputClass} placeholder="G.O.(Rt) No. 1234/2026/LSGD" value={value.official_reference} onChange={(e) => set({ official_reference: e.target.value })} />
      </Labelled>
      <Labelled id={`${id}-pages`} label="Number of pages" hint="Optional. A whole number from 1.">
        <input id={`${id}-pages`} inputMode="numeric" className={cn(inputClass, "w-32")} placeholder="24" value={value.page_count} onChange={(e) => set({ page_count: e.target.value })} />
      </Labelled>
    </>
  );
}

/** A value our team collected without an official document (A34): team, date, method from GET /lists. */
function CollectorSource({ value, set }: { value: SourceState; set: (p: Partial<SourceState>) => void }) {
  const lists = useQuery({
    queryKey: ["staff", "lists"],
    queryFn: () => staff<{ lists: Record<string, { code: string; label: string }[]> }>("lists"),
    staleTime: Infinity,
  });
  const methods = (lists.data?.lists.collection_method ?? []).map((o) => ({ value: o.code, label: o.label }));
  return (
    <div className="flex flex-col gap-3">
      <p className="text-note" role="note">
        Only when there is no official document. It is not allowed for criminal cases, money amounts or election results (contests, votes and results): those
        need an official document.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <Labelled id="source-team" label={<>Team <Req /></>} hint="The team's name, never a person's phone or email.">
          <input id="source-team" className={inputClass} placeholder="Ernakulam field team" value={value.team} onChange={(e) => set({ team: e.target.value })} />
        </Labelled>
        <Labelled id="source-collected-on" label={<>Collected on <Req /></>} hint="The date the team collected it, not a future date.">
          <input id="source-collected-on" type="date" className={inputClass} value={value.collected_on} onChange={(e) => set({ collected_on: e.target.value })} />
        </Labelled>
        <Labelled id="source-method" label={<>How it was collected <Req /></>}>
          <SearchSelect id="source-method" value={value.method} onChange={(v) => set({ method: v })} options={methods} />
        </Labelled>
        <Labelled id="source-note" label="Note" hint="Optional. Anything a checker should know.">
          <input id="source-note" className={inputClass} placeholder="Read from the ward office notice board" value={value.note} onChange={(e) => set({ note: e.target.value })} />
        </Labelled>
      </div>
      <ErrorNote error={lists.error} />
    </div>
  );
}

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
function UploadSource({ value, set, reason, types }: { value: SourceState; set: (p: Partial<SourceState>) => void; reason: string; types: { value: string; label: string }[] }) {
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
    if (file.size > MAX_DOCUMENT_BYTES) return setProblem("The file is larger than 10 MB. Upload a smaller copy, or link to the document instead.");
    if (!value.title.trim() || !value.publisher.trim()) return setProblem("Give the document's title and who published it.");
    if (!reason.trim()) return setProblem("Give the reason for the change first (below): it is stored with the file.");
    const more = details(value);
    if (more.error) return setProblem(more.error);
    setProblem(null);
    const form = new FormData();
    form.append("file", file);
    form.append("title", value.title.trim());
    form.append("publisher", value.publisher.trim());
    form.append("reason", reason.trim());
    if (value.document_on) form.append("document_on", value.document_on);
    if (value.record_type) form.append("record_type", value.record_type);
    if (value.republish === "no") form.append("link_only", "true");
    for (const [k, v] of Object.entries(more.extra ?? {})) form.append(k, String(v));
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
      <Labelled id="source-file" label={<>File <Req /></>} hint="PDF, image (jpg, png, webp), Word, Excel, PowerPoint, OpenDocument, CSV or text; up to 10 MB. The same file is stored only once.">
        <input id="source-file" type="file" accept={DOCUMENT_TYPES} className="text-note" onChange={(e) => (setFile(e.target.files?.[0] ?? null), setChecked(false))} />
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
          <SearchSelect id="source-up-type" value={value.record_type} onChange={(v) => set({ record_type: v })} options={types} />
        </Labelled>
      )}
      <Details id="source-up" value={value} set={(p) => (set(p), setChecked(false))} />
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
