"use client";

import { keepPreviousData, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, FilterIcon, FolderOpenIcon, PencilIcon, PlusIcon, SearchIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui";
import { formatCount, formatPaise } from "@/lib/api/format";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { canEdit, canImport, canVerify, staff, type FieldSpec } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { addedOnOwnPage, kindLabel, parentKindsOf, splitLabel } from "./catalogue";
import { CsvTransfer } from "./CsvTransfer";
import { optionLabel } from "./FieldInput";
import { DataTable, WIDE, rowClick } from "./DataTable";
import { ROW_CHOICES, setRows, useMenuState } from "./menuState";
import { Picker } from "./Picker";
import { Badge, Crumbs, ErrorNote, Loading, Pager, SelectionBar, inputClass, kindCrumbs, useKinds } from "./parts";
import { ConfirmVerify, VERIFY_MAX, VerifyOne, VerifyReport, toVerify, useBulkVerify, type ToVerify } from "./UnverifiedQueue";

/** One value of a table row (GET /kinds/{kind}/records). `verified` is null for values that are part of the record's ID. */
type Cell = { value: unknown; label?: string; verified?: boolean | null; claim_id?: string; source?: string };
/** A row; the kind's worked-out columns (`holder`, `status`, `money`…) sit on it next to `values`. */
type Row = {
  id: string;
  label: string;
  withdrawn: boolean;
  merged_into: string | null;
  values?: Record<string, Cell>;
  verification?: { verified: number; not_verified: number };
} & Record<string, unknown>;
type Table = { columns: string[]; rows: Row[]; total: number; page: number; page_size: number; pages: number };

/** What a table cell shows: the readable label when there is one, else the value in words. */
export function cellText(cell: Cell | undefined): string {
  if (!cell || cell.value === null || cell.value === undefined || cell.value === "") return "—";
  if (cell.label) return cell.label;
  if (typeof cell.value === "boolean") return cell.value ? "Yes" : "No";
  return typeof cell.value === "object" ? JSON.stringify(cell.value) : String(cell.value);
}

/** The same, with the field's type: dates and rupees as people write them. */
export function shownCell(cell: Cell | undefined, field: FieldSpec | undefined): string {
  if (cell && !cell.label) {
    if (field?.type === "paise" && typeof cell.value === "number") return formatPaise(cell.value, "en");
    if (field?.type === "date" && typeof cell.value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(cell.value)) return formatDate(cell.value, "en");
  }
  return cellText(cell);
}

/** Parts of a record's ID that say nothing to a reader; the record itself still shows them. */
const TECHNICAL = new Set(["term_key"]);
/** The most value columns a table shows, worked-out ones included, so it fits a laptop; a record shows every value. */
const COLUMNS_MAX = 4;
/** Columns after the second wait for a wide screen, so the table never needs sideways scrolling. */
const columnClass = (place: number) => (place < 2 ? WIDE : "hidden min-[90rem]:table-cell");

/**
 * The columns worth showing: one that only repeats the record's name is left out, and its Malayalam version goes under
 * the name instead (`ml`). `worked` is how many worked-out columns share the table.
 */
export function tableColumns(columns: string[], rows: { label: string | null; values?: Row["values"] }[], worked = 0): { shown: string[]; ml: string | null } {
  const repeats = columns.filter((c) => rows.length > 0 && rows.every((r) => cellText(r.values?.[c]) === r.label));
  const ml = columns.find((c) => c.endsWith(".ml") && repeats.includes(c.replace(/\.ml$/, ".en"))) ?? null;
  return { shown: columns.filter((c) => !repeats.includes(c) && c !== ml && !TECHNICAL.has(c)).slice(0, Math.max(2, COLUMNS_MAX - worked)), ml };
}

/** A worked-out value in words: a name ({label}), a list of names, a count, yes/no or a date. */
export function workedText(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "number") return formatCount(v);
  if (typeof v === "string") return /^\d{4}-\d{2}-\d{2}T/.test(v) ? formatDate(v, "en") : v;
  if (Array.isArray(v)) return v.length ? v.map(workedText).join(", ") : "—";
  if (typeof v === "object" && "label" in v) return workedText((v as { label: unknown }).label);
  return JSON.stringify(v);
}

const rupees = (p: unknown) => (typeof p === "number" ? formatPaise(p, "en") : "—");
type Obj = Record<string, unknown>;
type Worked = { key: string; title: string; text?: (v: Obj) => string };

/** The columns a kind's table works out when asked (API reference, "Worked-out columns"); each can be sorted on. */
export const WORKED_OUT: Record<string, Worked[]> = {
  post: [{ key: "holder", title: "Holder now" }],
  legislature_term: [
    { key: "members_entered", title: "Members entered", text: (v) => `${v.entered} of ${v.seats}` },
    { key: "sitting", title: "Sitting now" },
  ],
  election: [
    { key: "when", title: "When" },
    { key: "contests", title: "Contests" },
    { key: "manifestos", title: "Manifestos" },
  ],
  party: [{ key: "current_front", title: "Front now" }],
  front: [{ key: "member_parties", title: "Member parties now", text: (v) => workedText(v.parties) }],
  local_body: [
    { key: "wards", title: "Wards" },
    { key: "district_now", title: "District now" },
  ],
  district: [{ key: "local_bodies_now", title: "Local bodies now" }],
  constituency: [
    { key: "assembly_seats", title: "Assembly seats" },
    { key: "wards_and_bodies", title: "Wards and local bodies" },
  ],
  promise: [
    { key: "status", title: "Status" },
    {
      key: "progress",
      title: "Progress",
      text: (v) => (v.target == null ? workedText(v.documented) : `${workedText(v.documented ?? 0)} of ${workedText(v.target)}${v.unit ? ` ${v.unit}` : ""}`),
    },
  ],
  work: [
    { key: "status", title: "Status" },
    { key: "money", title: "Money", text: (v) => `${rupees(v.sanctioned_paise)} sanctioned · ${rupees(v.spent_paise)} spent` },
    { key: "multi_seat", title: "More than one seat" },
  ],
  affidavit: [{ key: "totals_paise", title: "Assets · liabilities", text: (v) => `${rupees((v.assets as Obj)?.all)} · ${rupees((v.liabilities as Obj)?.all)}` }],
  source_record: [
    { key: "hash12", title: "Short ID" },
    { key: "file", title: "Stored file", text: (v) => `${v.media_type}, ${Math.max(1, Math.round(Number(v.size_bytes) / 1024))} KB` },
    { key: "cited", title: "Cited by", text: (v) => `${workedText(v.records)} records (${workedText(v.claims)} values)` },
    { key: "added_at", title: "Added" },
  ],
  council_meeting: [{ key: "decisions", title: "Decisions" }],
};

/**
 * The table's address (`/admin?kind=…&q=…&withdrawn=…`) as the API query, `size` rows a page. Every key but
 * `kind` and `size` is sent as is, so a field filter (`gender_code=female`) in the address filters the table.
 */
export function tableQuery(address: URLSearchParams, size: number): URLSearchParams {
  const query = new URLSearchParams(address);
  query.delete("kind");
  query.delete("size");
  query.set("page", String(Math.max(1, Number(query.get("page")) || 1)));
  query.set("page_size", String(size));
  return query;
}

/** The filters set in the address, as chips: [address key, words]. */
export function activeFilters(address: URLSearchParams, fields: FieldSpec[]): [string, string][] {
  const chips: [string, string][] = [];
  address.forEach((value, key) => {
    if (!value || key === "kind" || key === "page" || key === "size" || key === "sort") return;
    if (key === "q") chips.push([key, `Search: “${value}”`]);
    else if (key === "withdrawn") chips.push([key, value === "true" ? "Withdrawn only" : "Live only"]);
    else if (key === "unverified") chips.push([key, value === "true" ? "Waiting for a checker" : "Fully verified"]);
    else {
      const field = fields.find((f) => f.key === key);
      const words = value === "true" ? "Yes" : value === "false" ? "No" : optionLabel(field, value);
      chips.push([key, `${field?.label ?? key}: ${words}`]);
    }
  });
  return chips;
}

/** The buttons above the table: the address key and value each stands for. */
const VIEWS: { key: "" | "unverified" | "withdrawn"; value: string; label: string }[] = [
  { key: "", value: "", label: "All" },
  { key: "unverified", value: "true", label: "To verify" },
  { key: "unverified", value: "false", label: "Verified" },
  { key: "withdrawn", value: "true", label: "Withdrawn" },
];
/** The kind's own filters shown next to the search; the rest open with "More filters". */
const FILTERS_SHOWN = 2;

/**
 * One kind's page (admin notes A19, N2–N9): every record of the kind as a table (GET /kinds/{kind}/records). The search,
 * filters, sort and page live in the address, so Back works and a dashboard figure can link to a filtered table.
 * A row opens the record; checkers verify one row, or tick several and verify them together (POST /verify), always
 * sending the claims shown, so a value changed meanwhile is skipped.
 */
export function RecordFinder({ kind }: { kind: string }) {
  const me = useMe();
  const router = useRouter();
  const address = useSearchParams();
  const kinds = useKinds();
  const queryClient = useQueryClient();
  const [typed, setTyped] = useState(address.get("q") ?? "");
  const [moreFilters, setMoreFilters] = useState(false);
  /** The ticked records, kept across pages, each with the claims it showed. */
  const [ticked, setTicked] = useState<Map<string, ToVerify>>(new Map());
  /** The record whose Verify button was pressed. */
  const [one, setOne] = useState<ToVerify | null>(null);
  /** The names of the records last sent, for the ones the server skips. */
  const [names, setNames] = useState<Map<string, string>>(new Map());
  const verify = useBulkVerify(async () => {
    setTicked(new Map());
    await queryClient.invalidateQueries({ queryKey: ["staff"] });
  });
  // The outcome is written above the table: bring it into view.
  const outcome = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (verify.result || verify.error) outcome.current?.scrollIntoView({ block: "center" });
  }, [verify.result, verify.error]);

  const { rows: size } = useMenuState();
  const params = tableQuery(address, size);
  const page = Number(params.get("page"));
  const sort = params.get("sort") ?? "";
  // The export takes the table's filters, not its page.
  const filters = new URLSearchParams(params);
  filters.delete("page");
  filters.delete("page_size");
  const path = `kinds/${encodeURIComponent(kind)}/records`;
  const table = useQuery({
    queryKey: ["staff", "table", kind, params.toString()],
    placeholderData: keepPreviousData,
    queryFn: () => staff<Table>(`${path}?${params}`),
  });
  const total = table.data?.total ?? 0;

  // An old link, or bigger pages: go to the last page there is.
  const last = Math.max(1, Math.ceil(total / size));
  let past: string | null = null;
  if (table.data && !table.isPlaceholderData && page > last) {
    const next = new URLSearchParams(address);
    next.set("page", String(last));
    past = `/admin?${next}`;
  }
  useEffect(() => {
    if (past) router.replace(past, { scroll: false });
  }, [past, router]);

  /** The address with changes: a value of "" drops the key; any change but the page goes back to page 1. */
  const addressWith = (changes: Record<string, string>) => {
    const next = new URLSearchParams(address);
    if (!("page" in changes)) next.delete("page");
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    return `/admin?${next}`;
  };
  const go = (changes: Record<string, string>) => {
    // A filter can hide ticked rows: start again, so nothing unseen is verified.
    if (!("page" in changes) && !("sort" in changes)) setTicked(new Map());
    router.push(addressWith(changes), { scroll: false });
  };

  if (kinds.isPending) return <Loading />;
  if (kinds.error) return <ErrorNote error={kinds.error} />;
  const spec = kinds.data.find((k) => k.kind === kind);
  if (!spec) {
    return (
      <p className="text-note">
        There is no record kind “{kind}”.{" "}
        <Link href="/admin" className="underline">
          Back to the dashboard
        </Link>
      </p>
    );
  }
  const { name, note } = splitLabel(spec.label);
  const label = name.toLowerCase();
  const canAdd = canEdit(me) && spec.can_create && addedOnOwnPage(kind);
  const checker = canVerify(me);
  const chips = activeFilters(address, spec.fields);
  const listFields = spec.fields.filter((f) => f.type === "bool" || (f.type === "code" && f.codes?.length));
  // A chosen filter always stays in sight; a single leftover is shown rather than hidden behind the button.
  const main = listFields.filter((f, i) => i < FILTERS_SHOWN || address.get(f.key));
  const hidden = listFields.length - main.length > 1 ? listFields.length - main.length : 0;
  const shownFields = moreFilters || !hidden ? listFields : main;
  // Filters with no control of their own here, such as one person's records from a link.
  const loose = chips.filter(([key, words]) => key !== "q" && key !== "unverified" && !(key === "withdrawn" && words === "Withdrawn only") && !listFields.some((f) => f.key === key));
  const worked = WORKED_OUT[kind] ?? [];
  const open = (id: string) => `/admin/record?id=${encodeURIComponent(id)}`;
  const clear = () => {
    setTyped("");
    setTicked(new Map());
    router.push(`/admin?kind=${encodeURIComponent(kind)}`, { scroll: false });
  };

  const rows = table.data?.rows ?? [];
  const { shown: columns, ml } = tableColumns(table.data?.columns ?? [], rows, worked.length);
  const items = rows.map((r) => toVerify(r, kind));
  // A withdrawn record is not on the public site: nothing to verify until it is restored.
  const waiting = items.filter((it, i) => it.unverified > 0 && !rows[i].withdrawn);
  const tickedHere = waiting.filter((it) => ticked.has(it.id)).length;
  const tick = (list: ToVerify[], on: boolean) => {
    const next = new Map(ticked);
    for (const it of list) {
      if (on) next.set(it.id, it);
      else next.delete(it.id);
    }
    setTicked(next);
  };
  const send = (check: boolean) => {
    const chosen = [...ticked.values()];
    if (check) setNames(new Map(chosen.flatMap((it) => (it.label ? [[it.id, it.label] as const] : []))));
    return verify.run({ items: chosen.map((it) => ({ id: it.id, ...(it.expected && Object.keys(it.expected).length > 0 && { expected: it.expected }) })) }, check);
  };
  const heading = (key: string, title: string, className?: string) => {
    const up = sort === key;
    const down = sort === `-${key}`;
    // "Department (as written, …)": the heading is the name, the rest shows on hover.
    const words = splitLabel(title);
    return (
      <th key={key} scope="col" className={className} aria-sort={up ? "ascending" : down ? "descending" : undefined}>
        <button type="button" title={words.note ? title : undefined} className="inline-flex cursor-pointer items-center gap-1 font-bold underline-offset-4 hover:underline" onClick={() => go({ sort: up ? `-${key}` : key })}>
          {words.note && words.name === "Name" ? title : words.name}
          {up && <ArrowUpIcon aria-hidden className="size-3.5" />}
          {down && <ArrowDownIcon aria-hidden className="size-3.5" />}
        </button>
      </th>
    );
  };

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <Crumbs items={kindCrumbs(kinds.data, kind)} />
          <h1 className="mt-1 text-district-name">{name}</h1>
          <p className="max-w-2xl text-note text-muted-foreground">
            {note && `${note.charAt(0).toUpperCase()}${note.slice(1)}. `}
            <WhereAdded kind={kind} label={label} canCreate={spec.can_create} />
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CsvTransfer kind={kind} filters={filters} canImport={canImport(me)} />
          {canAdd && (
            <Button asChild size="back" className="h-10 gap-2 px-4">
              <Link href={`/admin/new?kind=${encodeURIComponent(kind)}`}>
                <PlusIcon aria-hidden className="size-4" />
                Add {label}
              </Link>
            </Button>
          )}
        </div>
      </div>

      <ViewTabs path={path} filters={filters} hrefOf={(v) => addressWith({ unverified: "", withdrawn: "", ...(v.key && { [v.key]: v.value }) })} onGo={() => setTicked(new Map())} />

      <div className="flex flex-wrap items-center gap-2">
        <form role="search" className="relative w-full sm:w-80" onSubmit={(e) => (e.preventDefault(), go({ q: typed.trim() }))}>
          <SearchIcon aria-hidden className="pointer-events-none absolute top-3 left-4 size-4 text-muted-foreground" />
          <input
            type="search"
            aria-label={`Search ${label}`}
            placeholder="Search, then Enter"
            className={cn(inputClass, "rounded-full pl-10 text-note focus-visible:-outline-offset-2")}
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
              if (!e.target.value && address.get("q")) go({ q: "" }); // the box's own clear button
            }}
          />
        </form>
        {shownFields.map((f) => (
          <Picker
            key={f.key}
            label={f.label}
            pill
            value={address.get(f.key) ?? ""}
            onChange={(v) => go({ [f.key]: v })}
            options={[
              { value: "", label: `${splitLabel(f.label).name}: any` },
              ...(f.type === "bool" ? [["true", "Yes"], ["false", "No"]] : (f.codes ?? []).map((c) => [c, optionLabel(f, c)])).map(([value, words]) => ({ value, label: f.type === "bool" ? `${splitLabel(f.label).name}: ${words.toLowerCase()}` : words })),
            ]}
          />
        ))}
        {hidden > 0 && (
          <Button type="button" variant="outline" size="back" className="h-10 gap-2 bg-secondary px-4 hover:bg-verify" aria-expanded={moreFilters} onClick={() => setMoreFilters(!moreFilters)}>
            <FilterIcon aria-hidden className="size-4" />
            {moreFilters ? "Fewer filters" : `${hidden} more filters`}
          </Button>
        )}
        {loose.map(([key, words]) => (
          <button key={key} type="button" className="inline-flex h-10 max-w-full items-center gap-2 rounded-full border-2 border-border bg-secondary px-4 text-note hover:bg-accent" aria-label={`Remove filter ${words}`} onClick={() => go({ [key]: "" })}>
            <span className="truncate">{words}</span>
            <XIcon aria-hidden className="size-4 shrink-0" />
          </button>
        ))}
        {chips.length > 0 && (
          <Button type="button" variant="ghost" size="back" className="h-10 px-4" onClick={clear}>
            Clear all
          </Button>
        )}
      </div>

      <div ref={outcome} className="empty:hidden">
        {verify.result && (
          <div className="rounded-md border-2 border-border bg-badge-done-bg p-4">
            <VerifyReport answer={verify.result} names={names} />
          </div>
        )}
        <ErrorNote error={verify.error} />
      </div>
      <ErrorNote error={table.error} />
      {table.isPending && <Loading />}
      {table.data && total === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-md border-2 border-border bg-card px-5 py-12 text-center">
          <FolderOpenIcon aria-hidden className="size-8 text-muted-foreground" />
          <p className="text-brand">{chips.length ? `No ${label} matches` : `No ${label} yet`}</p>
          <p className="text-note text-muted-foreground">{chips.length ? "Try another word or filter." : "Records appear here once they are added or loaded."}</p>
          {chips.length > 0 && (
            <Button type="button" variant="outline" size="back" className="mt-2 h-10 px-4" onClick={clear}>
              Show all
            </Button>
          )}
        </div>
      )}
      {rows.length > 0 && (
        <DataTable
          busy={table.isPlaceholderData}
          footer={<Pager page={page} size={size} shown={rows.length} total={total} noun={total === 1 ? "record" : "records"} onPage={(n) => go({ page: String(n) })} sizes={ROW_CHOICES} onSize={setRows} />}
        >
          <thead>
            <tr>
              {checker && (
                <th scope="col">
                  <input
                    type="checkbox"
                    aria-label="Select every row on this page that has values to verify"
                    disabled={waiting.length === 0}
                    checked={waiting.length > 0 && tickedHere === waiting.length}
                    ref={(box) => {
                      if (box) box.indeterminate = tickedHere > 0 && tickedHere < waiting.length;
                    }}
                    onChange={(e) => tick(waiting, e.target.checked)}
                  />
                </th>
              )}
              {heading("label", "Name")}
              {columns.map((c, n) => heading(c, spec.fields.find((f) => f.key === c)?.label ?? c, columnClass(worked.length + n)))}
              {worked.map((w, n) => heading(w.key, w.title, columnClass(n)))}
              {heading("unverified", "Status")}
              {canEdit(me) && (
                <th scope="col" className={WIDE}>
                  <span className="sr-only">Edit</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const item = items[i];
              const mlName = ml ? cellText(r.values?.[ml]) : "—";
              return (
                <tr key={r.id} className="cursor-pointer" data-selected={ticked.has(r.id)} onClick={rowClick(() => router.push(open(r.id)))}>
                  {checker && (
                    <td>
                      <input type="checkbox" aria-label={`Select ${r.label || r.id}`} disabled={!waiting.includes(item)} checked={ticked.has(r.id)} onChange={(e) => tick([item], e.target.checked)} />
                    </td>
                  )}
                  <th scope="row" className="min-w-36 md:min-w-44">
                    <Link href={open(r.id)} className="line-clamp-3 font-bold break-words underline-offset-4 hover:underline">
                      {r.label || r.id}
                    </Link>
                    {mlName !== "—" && (
                      <span lang="ml" className="block text-row-meta break-words text-muted-foreground">
                        {mlName}
                      </span>
                    )}
                    <span className="mt-1 flex gap-1 empty:hidden">
                      {r.withdrawn && <Badge tone="bad">Withdrawn</Badge>}
                      {r.merged_into && <Badge tone="muted">Merged</Badge>}
                    </span>
                  </th>
                  {columns.map((c, n) => {
                    const cell = r.values?.[c];
                    const words = shownCell(cell, spec.fields.find((f) => f.key === c));
                    return (
                      <TextCell key={c} words={words} className={columnClass(worked.length + n)}>
                        {cell?.verified === false && words !== "—" && (
                          <span className="ml-1 font-bold text-muted-foreground" title="Not verified yet">
                            ?
                          </span>
                        )}
                      </TextCell>
                    );
                  })}
                  {worked.map((w, n) => {
                    const v = r[w.key];
                    return <TextCell key={w.key} className={columnClass(n)} words={w.text && v && typeof v === "object" ? w.text(v as Obj) : workedText(v)} />;
                  })}
                  <td className="whitespace-nowrap">
                    {item.unverified > 0 ? (
                      checker && !r.withdrawn ? (
                        <Button type="button" size="back" className="h-9 px-4" aria-label={`Verify ${r.label || r.id}`} disabled={verify.busy} onClick={() => setOne(item)}>
                          Verify {formatCount(item.unverified)}
                        </Button>
                      ) : (
                        <span className="rounded-full bg-verify px-2.5 py-0.5 text-row-meta">{formatCount(item.unverified)} to verify</span>
                      )
                    ) : r.verification?.verified ? (
                      <span className="inline-flex items-center gap-1.5">
                        <CheckIcon aria-hidden className="size-4" />
                        Verified
                      </span>
                    ) : (
                      <span className="text-muted-foreground">No values</span>
                    )}
                  </td>
                  {canEdit(me) && (
                    <td className={cn(WIDE, "w-12")}>
                      {!r.withdrawn && (
                        <Link href={`${open(r.id)}&edit=1`} aria-label={`Edit ${r.label || r.id}`} title="Edit" className="inline-flex size-9 items-center justify-center rounded-full border-2 border-transparent hover:border-border hover:bg-accent">
                          <PencilIcon aria-hidden className="size-4" />
                        </Link>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      )}

      {checker && ticked.size > 0 && (
        <SelectionBar count={ticked.size} max={VERIFY_MAX} busy={verify.busy} onClear={() => setTicked(new Map())}>
          <Button type="button" size="back" className="h-9 px-4" disabled={verify.busy || ticked.size > VERIFY_MAX} onClick={() => void send(true)}>
            {verify.busy ? "Checking…" : "Verify selected"}
          </Button>
        </SelectionBar>
      )}
      {one && (
        <VerifyOne
          item={one}
          kindName={name}
          onClose={() => setOne(null)}
          onVerified={() => {
            setOne(null);
            tick([one], false);
          }}
        />
      )}
      {verify.preview && <ConfirmVerify preview={verify.preview} names={names} everything={false} busy={verify.busy} onConfirm={() => void send(false)} onCancel={() => verify.setPreview(null)} />}
    </section>
  );
}

/** A value in at most two lines; the full text shows on hover and on the record. */
function TextCell({ words, className, children }: { words: string; className: string; children?: ReactNode }) {
  return (
    <td className={cn(className, "max-w-72", words.length <= 14 ? "whitespace-nowrap" : "min-w-36", words === "—" && "text-muted-foreground")}>
      <span className="line-clamp-2 break-words" title={words.length > 60 ? words : undefined}>
        {words}
        {children}
      </span>
    </td>
  );
}

/** All, To verify, Verified and Withdrawn, each with its count under the other filters in use. */
function ViewTabs({ path, filters, hrefOf, onGo }: { path: string; filters: URLSearchParams; hrefOf: (v: (typeof VIEWS)[number]) => string; onGo: () => void }) {
  const counts = useQueries({
    queries: VIEWS.map((v) => {
      const p = new URLSearchParams(filters);
      for (const key of ["unverified", "withdrawn", "sort"]) p.delete(key);
      if (v.key) p.set(v.key, v.value);
      p.set("page_size", "1");
      return { queryKey: ["staff", "table", path, "count", p.toString()], queryFn: () => staff<Table>(`${path}?${p}`) };
    }),
  });
  const chosen = VIEWS.find((v) => v.key && filters.get(v.key) === v.value) ?? VIEWS[0];
  return (
    <nav aria-label="Which records">
      <ul className="flex flex-wrap gap-2">
        {VIEWS.map((v, i) => {
          const current = v === chosen;
          const count = counts[i].data?.total;
          return (
            <li key={v.label}>
              <Link
                href={hrefOf(v)}
                scroll={false}
                onClick={onGo}
                aria-current={current ? "page" : undefined}
                className={cn("inline-flex h-10 items-center gap-2 rounded-full border-2 border-border px-4 text-note font-bold whitespace-nowrap", current ? "bg-primary text-primary-foreground" : "bg-card hover:bg-accent")}
              >
                {v.label}
                {count !== undefined && <span className={cn("font-normal tabular-nums", !current && "text-muted-foreground")}>{formatCount(count)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Where new records of a kind with no Add button come from (admin notes D11–D29). */
function WhereAdded({ kind, label, canCreate }: { kind: string; label: string; canCreate: boolean }) {
  const kinds = useKinds();
  if (!canCreate) return <>These records are uploaded or loaded, not added here. You can still correct and verify them.</>;
  if (addedOnOwnPage(kind)) return null;
  if (kind === "source_record") return <>A source is added in the form where you add a fact.</>;
  const parents = parentKindsOf(kind).map((p) => splitLabel(kindLabel(kinds.data, p)).name.toLowerCase());
  return parents.length ? (
    <>
      To add a new {label}, open its {parents.join(" or ")} and use &ldquo;Add&rdquo; there.
    </>
  ) : null;
}
