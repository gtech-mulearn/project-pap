"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronDownIcon, FolderSearchIcon, HistoryIcon, LinkIcon, PinIcon, UploadIcon, UsersIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { Button } from "./Button";
import { DateInput } from "./DateInput";
import { consoleRoutes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { formText, isoToDmy, parseValue, staff, type FieldSpec, type KindSpec, type SourceInput } from "@/lib/staff/client";
import { optionLabel } from "./FieldInput";
import { Picker } from "./Picker";
import { ErrorNote, Labelled, fileClass, inputClass, searchRecords, useKinds, useRecordTitle, choiceClass } from "./parts";
import { lastSource } from "./remember";
import { SearchSelect, type Option } from "./SearchSelect";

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
  /** The picked source's details in one line: issuer, date, type, ID, how often cited. */
  idDetail: string;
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
  idDetail: "",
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

const DATE: FieldSpec = { key: "date", type: "date", label: "", required: false };
/** A date typed day first (31-03-2026) as the API's YYYY-MM-DD: "" when empty, null when it is not a real date. */
const isoDate = (typed: string): string | null => {
  const d = parseValue(DATE, typed);
  return d.error ? null : ((d.value as string | undefined) ?? "");
};

/**
 * "Collected by our team" is refused for criminal cases, money amounts and election results (D34, A34): those always
 * need an official document, so the choice is not offered on their forms.
 */
const NEEDS_DOCUMENT = new Set(["affidavit_case", "contest", "candidacy"]);
export const collectorAllowed = (kind?: KindSpec) => !kind || (!NEEDS_DOCUMENT.has(kind.kind) && !kind.fields.some((f) => f.type === "paise"));

/** A row of GET /staff/v1/sources (the source_record table with its worked-out columns). */
export type SourceRow = {
  id: string;
  label: string | null;
  values?: Record<string, { value: unknown; label?: string } | undefined>;
  hash12?: string;
  file?: { media_type: string; size_bytes: number } | null;
  link_only?: boolean;
  cited?: { records: number; claims: number };
};

/** A source as a picker choice (N3): its title, then issuer, date, type, link or file, 12-character ID, link-only, how often cited. */
export function sourceOption(r: SourceRow): Option {
  const v = (k: string) => r.values?.[k];
  const dated = v("document_on")?.value;
  const detail = [
    formText(v("issuer_name.en")?.value) && `Issued by ${formText(v("issuer_name.en")?.value)}`,
    typeof dated === "string" && `dated ${isoToDmy(dated)}`,
    v("record_type_code")?.label,
    r.file ? "uploaded file" : "web link",
    r.hash12 && `ID ${r.hash12}`,
    r.link_only && "link only (not republished)",
    r.cited && `cited by ${r.cited.records} ${r.cited.records === 1 ? "record" : "records"}`,
  ].filter(Boolean);
  return { value: r.id, label: formText(v("title.en")?.value) || r.label || r.id, hint: detail.join(" · ") };
}

const findSources = async (q: string) =>
  (await staff<{ rows: SourceRow[] }>(`sources?${new URLSearchParams({ page_size: "20", withdrawn: "false", ...(q && { q }) })}`)).rows.map(sourceOption);

/** The source PAP already holds for a web link, or null. */
async function sourceAt(url: string): Promise<Option | null> {
  const r = await staff<{ rows: SourceRow[] }>(`sources?${new URLSearchParams({ q: url, page_size: "5" })}`);
  const row = r.rows.find((x) => x.values?.url?.value === url);
  return row ? sourceOption(row) : null;
}

/** A source to cite again: a web link that was saved is in PAP now, so it is picked there instead of being sent as new. */
export async function citeAgain(s: SourceState): Promise<SourceState> {
  if (s.mode !== "link") return s;
  const known = await sourceAt(s.url.trim()).catch(() => null);
  return known ? { ...emptySource("existing"), id: known.value, idLabel: known.label, idDetail: known.hint ?? "" } : s;
}

/** A remembered source in a few words. */
const sourceWords = (s: SourceState) => (s.mode === "collector" ? `Collected by ${s.team}` : s.idLabel || s.title || s.url);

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
    if (!s.team.trim() || !s.collected_on.trim() || !s.method) return { error: "Give the team's name, the date it was collected and how." };
    const collected = isoDate(s.collected_on);
    if (!collected || collected > new Date().toISOString().slice(0, 10)) return { error: "Give the date it was collected as DD-MM-YYYY: not a future date." };
    const note = s.note.trim();
    return { source: { collector: { team: s.team.trim(), collected_on: collected, method: s.method, ...(note && { note }) } } };
  }
  if (s.mode === "existing" || s.mode === "upload") {
    if (!s.id) return { error: s.mode === "upload" ? "Upload the file first, then preview." : "Search for the source by its title, publisher or link, and pick it." };
    return { source: { id: s.id, ...withPage } };
  }
  const url = s.url.trim();
  if (!/^https:\/\/\S+$/.test(url)) return { error: "Give the document's web link, starting with https://." };
  if (!s.title.trim() || !s.publisher.trim()) return { error: "Give the document's title and who published it." };
  const dated = isoDate(s.document_on);
  if (dated === null) return { error: "Give the document's date as DD-MM-YYYY, such as 31-03-2026." };
  const more = details(s);
  if (more.error) return { error: more.error };
  return {
    source: {
      url,
      title: s.title.trim(),
      publisher: s.publisher.trim(),
      ...(dated && { document_on: dated }),
      ...(s.record_type && { record_type: s.record_type }),
      ...(s.republish === "no" && { link_only: true }),
      ...more.extra,
      ...withPage,
    },
  };
}

const MODES: { mode: SourceMode; label: string; hint: string; icon: LucideIcon }[] = [
  { mode: "keep", label: "Same source", hint: "Keep the document the value already cites", icon: PinIcon },
  { mode: "link", label: "A web link", hint: "A page or file on an official website", icon: LinkIcon },
  { mode: "existing", label: "Already in PAP", hint: "Search the sources we have", icon: FolderSearchIcon },
  { mode: "upload", label: "Upload a file", hint: "A PDF, image, Word or Excel file", icon: UploadIcon },
  { mode: "collector", label: "Collected by our team", hint: "Only when no official document exists", icon: UsersIcon },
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
  kind,
  reason,
  problem,
}: {
  value: SourceState;
  onChange: (next: SourceState) => void;
  editing: boolean;
  /** The kind being added or corrected: some kinds may not cite "Collected by our team". */
  kind?: KindSpec;
  /** The form's reason, stored with an uploaded file. */
  reason: string;
  problem?: string;
}) {
  const kinds = useKinds();
  const typeField = kinds.data?.find((k) => k.kind === "source_record")?.fields.find((f) => f.key === "record_type_code");
  const types = (typeField?.codes ?? []).map((c) => ({ value: c, label: optionLabel(typeField, c) }));
  const set = (patch: Partial<SourceState>) => onChange({ ...value, ...patch });
  const [checkedUrl, setCheckedUrl] = useState("");
  // Offered until this form has a source of its own; read once, when the form opens.
  const [last] = useState(lastSource);
  const [finding, setFinding] = useState(false);
  const offered = last && (last.mode !== "collector" || collectorAllowed(kind)) && !value.id && !value.url && !value.title && !value.team ? last : null;
  // Remembered without a title (it came from another record): say which document it is.
  const untitled = offered?.mode === "existing" && !offered.idLabel;
  const readTitle = useRecordTitle(untitled ? offered.id : undefined);

  return (
    <fieldset className="flex min-w-0 flex-col gap-4">
      <legend className="text-panel-title">Where does it come from?</legend>
      <p className="text-note text-muted-foreground">Every value cites a document.{editing && " Pick a new one only when the correction comes from another document."}</p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-2 text-note">
        {MODES.filter((m) => (editing || m.mode !== "keep") && (m.mode !== "collector" || collectorAllowed(kind))).map((m) => (
          <label
            key={m.mode}
            className={choiceClass(value.mode === m.mode)}
          >
            <input type="radio" name="source-mode" className="sr-only" checked={value.mode === m.mode} onChange={() => set({ mode: m.mode, id: "", idLabel: "", idDetail: "" })} />
            <m.icon aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span className="min-w-0">
              <span className="block font-bold">{m.label}</span>
              <span className="block text-row-meta text-muted-foreground">{m.hint}</span>
            </span>
          </label>
        ))}
      </div>

      {offered && (
        <Button
          type="button"
          variant="outline"
          className="h-auto min-h-control max-w-full self-start py-1.5 text-left whitespace-normal"
          disabled={finding}
          onClick={async () => {
            setFinding(true);
            onChange(untitled ? { ...offered, idLabel: readTitle ?? "" } : await citeAgain(offered));
            setFinding(false);
          }}
        >
          <HistoryIcon aria-hidden className="size-4 shrink-0" />
          <span className="min-w-0 break-words">Use the last source again: {untitled ? (readTitle ?? "reading its title…") : sourceWords(offered)}</span>
        </Button>
      )}

      {value.mode === "link" && (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex flex-col gap-2 md:col-span-2">
            <Labelled id="source-url" label={<>Link <Req /></>} hint="The web address of the document.">
              <input
                id="source-url"
                type="url"
                className={inputClass}
                placeholder="https://www.niyamasabha.org/codes/members/m587.htm"
                value={value.url}
                onChange={(e) => set({ url: e.target.value })}
                onBlur={() => setCheckedUrl(value.url.trim())}
              />
            </Labelled>
            <KnownLink url={checkedUrl} onUse={(o) => set({ mode: "existing", id: o.value, idLabel: o.label, idDetail: o.hint ?? "" })} />
          </div>
          <Labelled id="source-title" label={<>Title <Req /></>} hint="The document's name, as its page shows it.">
            <input id="source-title" className={inputClass} placeholder="Members of the 15th Kerala Legislative Assembly" value={value.title} onChange={(e) => set({ title: e.target.value })} />
          </Labelled>
          <Labelled id="source-publisher" label={<>Published by <Req /></>} hint="Who published it: the office, not a person. Pick one of the offices in PAP, or type a new name.">
            <PublisherInput id="source-publisher" placeholder="Kerala Legislative Assembly Secretariat" value={value.publisher} onChange={(publisher) => set({ publisher })} />
          </Labelled>
          <Labelled id="source-date" label="Dated" hint="The date printed on the document, not today's date: 31-03-2026.">
            <DateInput id="source-date" value={value.document_on} onChange={(typed) => set({ document_on: typed })} />
          </Labelled>
          <Labelled id="source-republish" label="May be republished" hint="No, when its terms do not allow copying.">
            <Picker
              id="source-republish"
              value={value.republish}
              onChange={(republish: "yes" | "no") => set({ republish })}
              options={[
                { value: "yes", label: "Yes" },
                { value: "no", label: "No, link only" },
              ]}
            />
          </Labelled>
          <Details id="source" value={value} set={set} types={types} typeHint="Web page when left empty." />
        </div>
      )}

      {value.mode === "existing" && <ExistingSource value={value} set={set} />}
      {value.mode === "upload" && <UploadSource value={value} set={set} reason={reason} types={types} />}
      {value.mode === "collector" && <CollectorSource value={value} set={set} />}

      {value.mode !== "keep" && value.mode !== "collector" && (
        <Labelled id="source-page" label="Page" hint="Optional. The page the value is on.">
          <input id="source-page" inputMode="numeric" className={cn(inputClass, "w-32")} placeholder="12" value={value.page} onChange={(e) => set({ page: e.target.value })} />
        </Labelled>
      )}
      {value.mode === "link" && value.republish === "no" && (
        <p className="notice-warn p-3 text-note" role="note">
          A link-only source is never published, so the values citing it stay hidden on the public site, and it cannot be made republishable later.
        </p>
      )}
      {problem && <p className="text-row-meta text-destructive">{problem}</p>}
    </fieldset>
  );
}

const Req = () => <span className="text-row-meta font-normal text-destructive">Required</span>;

/** The optional details a web link or a file takes (A30, POST /documents), folded until asked for or filled in. */
function Details({ id, value, set, types, typeHint }: { id: string; value: SourceState; set: (p: Partial<SourceState>) => void; types: { value: string; label: string }[]; typeHint?: string }) {
  const [open, setOpen] = useState(!!(value.record_type || value.title_ml || value.official_reference || value.page_count));
  if (!open) {
    return (
      <Button type="button" variant="outline" className="self-start justify-self-start md:col-span-2" onClick={() => setOpen(true)}>
        More details (optional)
        <ChevronDownIcon aria-hidden className="size-4" />
      </Button>
    );
  }
  return (
    <>
      {types.length > 0 && (
        <Labelled id={`${id}-type`} label="Type" hint={typeHint}>
          <SearchSelect id={`${id}-type`} value={value.record_type} onChange={(v) => set({ record_type: v })} options={types} />
        </Labelled>
      )}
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
        <Labelled id="source-collected-on" label={<>Collected on <Req /></>} hint="The date the team collected it, not a future date: 31-03-2026.">
          <DateInput id="source-collected-on" value={value.collected_on} onChange={(typed) => set({ collected_on: typed })} />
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

/**
 * A source already in PAP (N3, N45): searched by title, issuer, link or 12-character ID (GET /staff/v1/sources), newest
 * first before typing. Once picked it shows as a card with its details, "View source" and "Change".
 */
function ExistingSource({ value, set }: { value: SourceState; set: (p: Partial<SourceState>) => void }) {
  if (value.id) return <SourceCard value={value} onChange={() => set({ id: "", idLabel: "", idDetail: "" })} />;
  return (
    <Labelled id="source-pick" label={<>Source <Req /></>} hint="Type part of its title, who issued it, its link or its 12-character ID, and pick it.">
      <SearchSelect
        id="source-pick"
        value=""
        onChange={(id, o) => set({ id, idLabel: o?.label ?? "", idDetail: o?.hint ?? "" })}
        searchKey="sources"
        placeholder="Members of the 15th Kerala Legislative Assembly"
        search={findSources}
      />
    </Labelled>
  );
}

/** The picked source: title, details, a link to it and a way to pick another. */
function SourceCard({ value, onChange }: { value: SourceState; onChange?: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-input bg-background px-3 py-2 text-note">
      <div className="flex min-w-0 flex-col [overflow-wrap:anywhere]">
        <strong>{value.idLabel || value.id}</strong>
        {value.idDetail && <span className="text-row-meta text-muted-foreground">{value.idDetail}</span>}
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" asChild variant="ghost">
          <Link href={consoleRoutes.record(value.id)} target="_blank" rel="noreferrer">
            View (new tab)
          </Link>
        </Button>
        {onChange && (
          <Button size="sm" type="button" variant="outline" onClick={onChange}>
            Change
          </Button>
        )}
      </div>
    </div>
  );
}

/** "Published by": the offices already in PAP (GET /options/organisation) are offered, and a new name can still be typed. */
function PublisherInput({ id, value, onChange, placeholder }: { id: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  const q = useDeferredValue(value.trim());
  const orgs = useQuery({ queryKey: ["staff", "pick", "organisation", q], staleTime: 60_000, queryFn: () => searchRecords(["organisation"], q, () => "") });
  return (
    <>
      <input id={id} list={`${id}-list`} className={inputClass} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off" />
      <datalist id={`${id}-list`}>
        {orgs.data?.map((o) => (
          <option key={o.value} value={o.label} />
        ))}
      </datalist>
    </>
  );
}

/** A link typed into the box that PAP already has as a source (N46): offered instead of a second copy. */
function KnownLink({ url, onUse }: { url: string; onUse: (o: Option) => void }) {
  const known = useQuery({
    queryKey: ["staff", "source-url", url],
    enabled: /^https:\/\/\S+$/.test(url),
    staleTime: 60_000,
    queryFn: () => sourceAt(url),
  });
  if (!known.data) return null;
  const o = known.data;
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-sm bg-secondary px-4 py-3 text-note">
      <span>
        Already in PAP: <strong>{o.label}</strong>
        {o.hint && <span className="block text-row-meta text-muted-foreground">{o.hint}</span>}
      </span>
      <Button size="sm" type="button" onClick={() => onUse(o)}>
        Use this one
      </Button>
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

  if (value.id) return <SourceCard value={value} />;

  const send = async (check: boolean) => {
    if (!file) return setProblem("Choose the file.");
    if (file.size > MAX_DOCUMENT_BYTES) return setProblem("The file is larger than 10 MB. Upload a smaller copy, or link to the document instead.");
    if (!value.title.trim() || !value.publisher.trim()) return setProblem("Give the document's title and who published it.");
    if (!reason.trim()) return setProblem("Fill in the reason first (the last box of this form): it is stored with the file.");
    const more = details(value);
    if (more.error) return setProblem(more.error);
    setProblem(null);
    const form = new FormData();
    form.append("file", file);
    form.append("title", value.title.trim());
    form.append("publisher", value.publisher.trim());
    form.append("reason", reason.trim());
    const dated = isoDate(value.document_on);
    if (dated === null) return setProblem("Give the document's date as DD-MM-YYYY, such as 31-03-2026.");
    if (dated) form.append("document_on", dated);
    if (value.record_type) form.append("record_type", value.record_type);
    if (value.republish === "no") form.append("link_only", "true");
    for (const [k, v] of Object.entries(more.extra ?? {})) form.append(k, String(v));
    setBusy(true);
    setError(null);
    try {
      const answer = await staff<{ id: string; hash12?: string; created?: boolean }>("documents", { method: "POST", body: form, check });
      if (check) setChecked(true);
      else
        set({
          id: answer.hash12 ?? answer.id,
          idLabel: value.title.trim(),
          idDetail: answer.created === false ? "Already in PAP: this file was stored before, so that copy is used." : `Stored now${answer.hash12 ? ` · ID ${answer.hash12}` : ""}`,
        });
    } catch (e) {
      setChecked(false);
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Labelled id="source-file" label={<>File <Req /></>} hint="PDF, image, Word, Excel, PowerPoint, CSV or text, up to 10 MB.">
        <input id="source-file" type="file" accept={DOCUMENT_TYPES} className={fileClass} onChange={(e) => (setFile(e.target.files?.[0] ?? null), setChecked(false))} />
      </Labelled>
      <Labelled id="source-up-title" label={<>Title <Req /></>}>
        <input id="source-up-title" className={inputClass} placeholder="G.O. sanctioning the Vyttila–Petta road work" value={value.title} onChange={(e) => (set({ title: e.target.value }), setChecked(false))} />
      </Labelled>
      <Labelled id="source-up-publisher" label={<>Published by <Req /></>} hint="Pick one of the offices in PAP, or type a new name.">
        <PublisherInput id="source-up-publisher" placeholder="Local Self Government Department" value={value.publisher} onChange={(publisher) => (set({ publisher }), setChecked(false))} />
      </Labelled>
      <Labelled id="source-up-date" label="Dated" hint="The date printed on the document: 31-03-2026.">
        <DateInput id="source-up-date" value={value.document_on} onChange={(typed) => (set({ document_on: typed }), setChecked(false))} />
      </Labelled>
      <Details id="source-up" value={value} set={(p) => (set(p), setChecked(false))} types={types} />
      <div className="flex flex-col gap-2 md:col-span-2">
        {problem && <p className="text-row-meta text-destructive">{problem}</p>}
        <ErrorNote error={error} />
        {checked && <p className="text-note">The file was checked. Storing it adds it to PAP as a source document, even if you then cancel this form.</p>}
        <div className="flex gap-2">
          <Button type="button" variant={checked ? "outline" : "default"} disabled={busy} onClick={() => void send(true)}>
            {busy && !checked ? "Checking…" : "Check file"}
          </Button>
          {checked && (
            <Button type="button" disabled={busy} onClick={() => void send(false)}>
              {busy ? "Storing…" : "Store file as the source"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
