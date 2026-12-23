"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui";
import { formatCount, formatPaise } from "@/lib/api/format";
import { formatDate } from "@/lib/dates";
import { canEdit, canImport, canVerify, staff, type FieldSpec } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { addedOnOwnPage, kindLabel, parentKindsOf, splitLabel } from "./catalogue";
import { CsvTransfer } from "./CsvTransfer";
import { optionLabel } from "./FieldInput";
import { Badge, Crumbs, ErrorNote, Labelled, Loading, inputClass, kindCrumbs, useKinds } from "./parts";
import { VERIFY_MAX, VerifyPreview, VerifyReport, useBulkVerify } from "./UnverifiedQueue";

/** One value of a table row (GET /kinds/{kind}/records). `verified` is null for values that are part of the record's ID. */
type Cell = { value: unknown; label?: string; verified?: boolean | null };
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

export const PAGE_SIZES = [25, 50, 100];

/** What a table cell shows: the readable label when there is one, else the value in words. */
export function cellText(cell: Cell | undefined): string {
  if (!cell || cell.value === null || cell.value === undefined || cell.value === "") return "—";
  if (cell.label) return cell.label;
  if (typeof cell.value === "boolean") return cell.value ? "Yes" : "No";
  return typeof cell.value === "object" ? JSON.stringify(cell.value) : String(cell.value);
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
 * The table's address (`/admin?kind=…&q=…&withdrawn=…`) as the API query: a page of 25, 50 or 100 rows. Every key but
 * `kind` and `size` is sent as is, so a field filter (`gender_code=female`) in the address filters the table.
 */
export function tableQuery(address: URLSearchParams): URLSearchParams {
  const query = new URLSearchParams(address);
  const size = Number(query.get("size"));
  query.delete("kind");
  query.delete("size");
  query.set("page", String(Math.max(1, Number(query.get("page")) || 1)));
  query.set("page_size", String(PAGE_SIZES.includes(size) ? size : 50));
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

/**
 * One kind's page (admin notes A19, N2–N9): every record of the kind as a table (GET /kinds/{kind}/records). The search,
 * filters, sort, page and page size live in the address, so Back works and a dashboard figure can link to a filtered table.
 * A row opens the record; checkers tick rows to verify them together (POST /verify). The field list is shown only inside
 * the add and edit forms (admin notes N24).
 */
export function RecordFinder({ kind }: { kind: string }) {
  const me = useMe();
  const router = useRouter();
  const address = useSearchParams();
  const kinds = useKinds();
  const queryClient = useQueryClient();
  const q = address.get("q") ?? "";
  const [text, setText] = useState(q);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const verify = useBulkVerify(async () => {
    setTicked(new Set());
    await queryClient.invalidateQueries({ queryKey: ["staff"] });
  });

  const params = tableQuery(address);
  const sort = params.get("sort") ?? "";
  const page = Number(params.get("page"));
  // The export takes the table's filters, not its page.
  const filters = new URLSearchParams(params);
  filters.delete("page");
  filters.delete("page_size");
  const table = useQuery({
    queryKey: ["staff", "table", kind, params.toString()],
    placeholderData: keepPreviousData,
    queryFn: () => staff<Table>(`kinds/${encodeURIComponent(kind)}/records?${params}`),
  });

  /** Change the address: a value of "" drops the key; any change but the page goes back to page 1. */
  const go = (changes: Record<string, string>) => {
    const next = new URLSearchParams(address);
    if (!("page" in changes)) next.delete("page");
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setTicked(new Set());
    verify.setPreview(null);
    router.push(`/admin?${next}`, { scroll: false });
  };

  if (kinds.isPending) return <Loading />;
  if (kinds.error) return <ErrorNote error={kinds.error} />;
  const spec = kinds.data.find((k) => k.kind === kind);
  if (!spec) {
    return (
      <p className="text-note">
        There is no record kind “{kind}”. <Link href="/admin" className="underline">Back to the dashboard</Link>
      </p>
    );
  }
  const { name, note } = splitLabel(spec.label);
  const label = name.toLowerCase();
  const canAdd = canEdit(me) && spec.can_create && addedOnOwnPage(kind);
  const checker = canVerify(me);
  const chips = activeFilters(address, spec.fields);
  const listFields = spec.fields.filter((f) => f.type === "bool" || (f.type === "code" && f.codes?.length));
  const worked = WORKED_OUT[kind] ?? [];
  const open = (id: string) => `/admin/record?id=${encodeURIComponent(id)}`;

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Crumbs items={kindCrumbs(kinds.data, kind)} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-section-title font-bold">{name}</h1>
            {note && <p className="text-note text-muted-foreground">{note.charAt(0).toUpperCase() + note.slice(1)}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {checker && (
              <Link href={`/admin/queue?kind=${encodeURIComponent(kind)}`} className={buttonVariants({ variant: "outline" })}>
                To verify
              </Link>
            )}
            {canAdd && (
              <Link href={`/admin/new?kind=${encodeURIComponent(kind)}`} className={buttonVariants()}>
                + Add {label}
              </Link>
            )}
          </div>
        </div>
        {spec.can_create && !addedOnOwnPage(kind) && <AddedElsewhere kind={kind} label={label} />}
        {!spec.can_create && <p className="text-note text-muted-foreground">These records cannot be added here: they are uploaded or come from the loaders. They can still be found, corrected and verified.</p>}
        {spec.can_create && !canEdit(me) && <p className="text-note text-muted-foreground">Adding and correcting records needs the editor role.</p>}
      </div>

      <CsvTransfer kind={kind} filters={filters} canImport={canImport(me)} />

      <form
        className="flex flex-col gap-3 rounded-md border-2 border-border bg-card p-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          go({ q: text.trim() });
        }}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Labelled id="q" label={`Search ${label}`} hint="Any words of the name, title or values shown. Leave it empty to list every record.">
              <input id="q" type="search" className={inputClass} placeholder="Ernakulam" value={text} onChange={(e) => setText(e.target.value)} />
            </Labelled>
          </div>
          <Button type="submit" className="sm:mb-7">
            Search
          </Button>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <FilterSelect id="withdrawn" label="Show" value={address.get("withdrawn") ?? ""} onChange={(v) => go({ withdrawn: v })} options={[["", "Live and withdrawn"], ["false", "Live only"], ["true", "Withdrawn only"]]} />
          <FilterSelect
            id="unverified"
            label="Checked"
            value={address.get("unverified") ?? ""}
            onChange={(v) => go({ unverified: v })}
            options={[["", "Any"], ["true", "Waiting for a checker"], ["false", "Fully verified"]]}
          />
          {listFields.map((f) => (
            <FilterSelect
              key={f.key}
              id={`filter-${f.key}`}
              label={f.label}
              value={address.get(f.key) ?? ""}
              onChange={(v) => go({ [f.key]: v })}
              options={[["", "Any"], ...(f.type === "bool" ? [["true", "Yes"], ["false", "No"]] : (f.codes ?? []).map((c) => [c, optionLabel(f, c)]))] as [string, string][]}
            />
          ))}
          <FilterSelect id="size" label="Rows a page" value={String(tableQuery(address).get("page_size"))} onChange={(v) => go({ size: v === "50" ? "" : v })} options={PAGE_SIZES.map((n) => [String(n), String(n)])} />
        </div>
        {chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" aria-label="Filters in use">
            {chips.map(([key, words]) => (
              <button
                key={key}
                type="button"
                className="rounded-full border-2 border-border px-3 py-1 text-row-meta hover:bg-accent"
                aria-label={`Remove filter ${words}`}
                onClick={() => (key === "q" && setText(""), go({ [key]: "" }))}
              >
                {words} ×
              </button>
            ))}
            <Link href={`/admin?kind=${encodeURIComponent(kind)}`} onClick={() => setText("")} className="text-row-meta underline">
              Clear all
            </Link>
          </div>
        )}
      </form>

      {verify.result && <VerifyReport answer={verify.result} />}
      <ErrorNote error={verify.error} />
      <ErrorNote error={table.error} />
      {table.isPending && <Loading />}
      {table.data && table.data.rows.length === 0 && (
        <div className="flex flex-col items-start gap-3 rounded-md border-2 border-dashed border-border p-6 text-note">
          {chips.length > 0 ? (
            <>
              <p>No {label} matches these filters.</p>
              <Link href={`/admin?kind=${encodeURIComponent(kind)}`} onClick={() => setText("")} className={buttonVariants({ variant: "outline" })}>
                Clear all filters
              </Link>
            </>
          ) : (
            <>
              <p>No {label} yet.</p>
              {canAdd && (
                <Link href={`/admin/new?kind=${encodeURIComponent(kind)}`} className={buttonVariants()}>
                  + Add {label}
                </Link>
              )}
            </>
          )}
        </div>
      )}
      {table.data && table.data.rows.length > 0 && (
        <div className="flex flex-col gap-2">
          <p role="status" className="text-row-meta text-muted-foreground">
            {formatCount((table.data.page - 1) * table.data.page_size + 1)}–{formatCount((table.data.page - 1) * table.data.page_size + table.data.rows.length)} of{" "}
            {formatCount(table.data.total)} {table.data.total === 1 ? "record" : "records"}
            {table.isFetching && " · Loading…"}
          </p>
          {checker && ticked.size > 0 && (
            <div className="sticky top-0 z-10 flex flex-col gap-2 rounded-md border-2 border-foreground bg-card p-3">
              <div className="flex flex-wrap items-center gap-2 text-note">
                <span className="font-bold">{ticked.size} selected</span>
                <Button type="button" variant="outline" disabled={verify.busy || ticked.size > VERIFY_MAX} onClick={() => void verify.run({ items: [...ticked].map((id) => ({ id })) }, true)}>
                  Preview: verify selected
                </Button>
                <Button type="button" variant="outline" disabled={verify.busy} onClick={() => (setTicked(new Set()), verify.setPreview(null))}>
                  Clear selection
                </Button>
              </div>
              {verify.preview && (
                <VerifyPreview
                  preview={verify.preview}
                  busy={verify.busy}
                  onConfirm={() => void verify.run({ items: [...ticked].map((id) => ({ id })) }, false)}
                  onCancel={() => verify.setPreview(null)}
                />
              )}
            </div>
          )}
          <div className="relative overflow-x-auto rounded-md border-2 border-border bg-card">
            <table className="w-full text-left text-note">
              <thead className="border-b-2 border-border">
                <tr>
                  {checker && (
                    <th scope="col" className="p-2">
                      <input
                        type="checkbox"
                        aria-label="Select every row on this page"
                        checked={table.data.rows.every((r) => ticked.has(r.id))}
                        onChange={(e) => (setTicked(e.target.checked ? new Set(table.data.rows.map((r) => r.id)) : new Set()), verify.setPreview(null))}
                      />
                    </th>
                  )}
                  {[
                    { key: "label", title: "Name" },
                    ...table.data.columns.map((c) => ({ key: c, title: spec.fields.find((f) => f.key === c)?.label ?? c })),
                    ...worked,
                    { key: "unverified", title: "Status" },
                  ].map((col) => (
                    <th key={col.key} scope="col" className="p-2" aria-sort={sort === col.key ? "ascending" : sort === `-${col.key}` ? "descending" : undefined}>
                      <button type="button" className="font-bold underline-offset-4 hover:underline" onClick={() => go({ sort: sort === col.key ? `-${col.key}` : col.key })}>
                        {col.title}
                        {sort === col.key ? " ↑" : sort === `-${col.key}` ? " ↓" : ""}
                      </button>
                    </th>
                  ))}
                  <th scope="col" className="p-2">
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-border">
                {table.data.rows.map((r) => (
                  <tr
                    key={r.id}
                    className="cursor-pointer align-top hover:bg-accent"
                    // The name link is the keyboard way in; a click anywhere else on the row opens the record too.
                    onClick={(e) => !(e.target as HTMLElement).closest("a, button, input") && router.push(open(r.id))}
                  >
                    {checker && (
                      <td className="p-2">
                        <input
                          type="checkbox"
                          aria-label={`Select ${r.label || r.id}`}
                          checked={ticked.has(r.id)}
                          onChange={(e) => {
                            const next = new Set(ticked);
                            if (e.target.checked) next.add(r.id);
                            else next.delete(r.id);
                            setTicked(next);
                            verify.setPreview(null);
                          }}
                        />
                      </td>
                    )}
                    <th scope="row" className="p-2 font-normal">
                      <Link href={open(r.id)} className="font-bold underline-offset-4 hover:underline">
                        {r.label || r.id}
                      </Link>
                      {r.withdrawn && (
                        <span className="ml-2">
                          <Badge tone="bad">Withdrawn</Badge>
                        </span>
                      )}
                      {r.merged_into && (
                        <span className="ml-2">
                          <Badge tone="muted">Merged</Badge>
                        </span>
                      )}
                    </th>
                    {table.data.columns.map((c) => {
                      const cell = r.values?.[c];
                      return (
                        <td key={c} className="p-2">
                          {cellText(cell)}
                          {cell?.verified === false && cellText(cell) !== "—" && (
                            <span className="ml-1 text-muted-foreground" title="Not verified yet">
                              ?
                            </span>
                          )}
                        </td>
                      );
                    })}
                    {worked.map((w) => {
                      const v = r[w.key];
                      return (
                        <td key={w.key} className="p-2">
                          {w.text && v && typeof v === "object" ? w.text(v as Obj) : workedText(v)}
                        </td>
                      );
                    })}
                    <td className="p-2 whitespace-nowrap">
                      {!r.verification || r.verification.verified + r.verification.not_verified === 0 ? (
                        "—"
                      ) : r.verification.not_verified > 0 ? (
                        <Badge tone="warn">? {r.verification.not_verified} not verified yet</Badge>
                      ) : (
                        <Badge tone="ok">✓ Verified</Badge>
                      )}
                    </td>
                    <td className="p-2 whitespace-nowrap text-right">
                      <Link href={open(r.id)} className="underline">
                        View
                      </Link>
                      {canEdit(me) && !r.withdrawn && (
                        <>
                          {" · "}
                          <Link href={`${open(r.id)}&edit=1`} className="underline">
                            Edit
                          </Link>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {table.data.pages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between gap-2">
              <Button type="button" variant="outline" disabled={page <= 1} onClick={() => go({ page: String(page - 1) })}>
                Previous
              </Button>
              <span className="text-row-meta text-muted-foreground">
                Page {table.data.page} of {table.data.pages}
              </span>
              <Button type="button" variant="outline" disabled={page >= table.data.pages} onClick={() => go({ page: String(page + 1) })}>
                Next
              </Button>
            </nav>
          )}
        </div>
      )}
    </section>
  );
}

/** One drop-down of the filter row; the first option is "no filter". */
function FilterSelect({ id, label, value, onChange, options }: { id: string; label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div className="w-48">
      <Labelled id={id} label={label}>
        <select id={id} className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map(([v, words]) => (
            <option key={v} value={v}>
              {words}
            </option>
          ))}
        </select>
      </Labelled>
    </div>
  );
}

/** Why a list-only page has no Add button, and where its records are added (admin notes D11–D29). */
function AddedElsewhere({ kind, label }: { kind: string; label: string }) {
  const kinds = useKinds();
  if (kind === "source_record") return <p className="text-note text-muted-foreground">Sources are added from the Source box of the form where a fact is added.</p>;
  const parents = parentKindsOf(kind).map((p) => splitLabel(kindLabel(kinds.data, p)).name.toLowerCase());
  if (!parents.length) return null;
  return (
    <p className="text-note text-muted-foreground">
      This page is a list. A new {label} is added from the page of its {parents.join(" or ")}: open it and use &ldquo;Add&rdquo; there.
    </p>
  );
}
