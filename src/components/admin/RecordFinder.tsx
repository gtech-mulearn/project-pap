"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui";
import { canEdit, canVerify, staff } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { addedOnOwnPage, kindLabel, parentKindsOf, splitLabel } from "./catalogue";
import { CsvTransfer } from "./CsvTransfer";
import { Badge, Crumbs, ErrorNote, Labelled, Loading, inputClass, kindCrumbs, useKinds } from "./parts";

/** One value of a table row (GET /kinds/{kind}/records). `verified` is null for values that are part of the record's ID. */
type Cell = { value: unknown; label?: string; verified?: boolean | null };
type Row = {
  id: string;
  label: string;
  withdrawn: boolean;
  merged_into: string | null;
  values?: Record<string, Cell>;
  verification?: { verified: number; not_verified: number };
};
type Table = { columns: string[]; rows: Row[]; total: number; page: number; pages: number };

const PAGE_SIZE = 50;

/** What a table cell shows: the readable label when there is one, else the value in words. */
export function cellText(cell: Cell | undefined): string {
  if (!cell || cell.value === null || cell.value === undefined || cell.value === "") return "—";
  if (cell.label) return cell.label;
  if (typeof cell.value === "boolean") return cell.value ? "Yes" : "No";
  return typeof cell.value === "object" ? JSON.stringify(cell.value) : String(cell.value);
}

/**
 * One kind's page (admin notes A19): every record of the kind as a table (GET /kinds/{kind}/records), paged, sorted by a
 * column header and filtered by withdrawn or waiting for a checker, with an optional search. Add one (editors, kinds with
 * `can_create`). The field list is shown only inside the add and edit forms (admin notes N24).
 */
export function RecordFinder({ kind, q }: { kind: string; q: string }) {
  const me = useMe();
  const router = useRouter();
  const kinds = useKinds();
  const [text, setText] = useState(q);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("");
  const [withdrawn, setWithdrawn] = useState<"" | "true" | "false">("");
  const [unverified, setUnverified] = useState(false);
  const query = q.trim();

  const params = new URLSearchParams({ page: String(page), page_size: String(PAGE_SIZE) });
  if (query) params.set("q", query);
  if (sort) params.set("sort", sort);
  if (withdrawn) params.set("withdrawn", withdrawn);
  if (unverified) params.set("unverified", "true");
  // The export takes the table's filters, not its page.
  const filters = new URLSearchParams(params);
  filters.delete("page");
  filters.delete("page_size");
  const table = useQuery({
    queryKey: ["staff", "table", kind, params.toString()],
    placeholderData: keepPreviousData,
    queryFn: () => staff<Table>(`kinds/${encodeURIComponent(kind)}/records?${params}`),
  });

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
            {canVerify(me) && (
              <Link href={`/admin/queue?kind=${encodeURIComponent(kind)}`} className={buttonVariants({ variant: "outline" })}>
                To verify
              </Link>
            )}
            {canEdit(me) && spec.can_create && addedOnOwnPage(kind) && (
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

      <CsvTransfer kind={kind} filters={filters} canImport={canEdit(me)} />

      <form
        className="flex flex-col gap-3 rounded-md border-2 border-border bg-card p-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          router.push(`/admin?${new URLSearchParams(text.trim() ? { kind, q: text.trim() } : { kind })}`);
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
          <div className="w-56">
            <Labelled id="withdrawn" label="Show">
              <select
                id="withdrawn"
                className={inputClass}
                value={withdrawn}
                onChange={(e) => (setWithdrawn(e.target.value as typeof withdrawn), setPage(1))}
              >
                <option value="">Live and withdrawn</option>
                <option value="false">Live only</option>
                <option value="true">Withdrawn only</option>
              </select>
            </Labelled>
          </div>
          <label className="flex items-center gap-2 pb-2 text-note">
            <input type="checkbox" checked={unverified} onChange={(e) => (setUnverified(e.target.checked), setPage(1))} />
            Only records waiting for a checker
          </label>
        </div>
      </form>

      <ErrorNote error={table.error} />
      {table.isPending && <Loading />}
      {table.data && table.data.rows.length === 0 && <p className="text-note">{query ? `No ${label} matches “${query}”.` : `No ${label} to show.`}</p>}
      {table.data && table.data.rows.length > 0 && (
        <div className="flex flex-col gap-2">
          <p role="status" className="text-row-meta text-muted-foreground">
            {table.data.total} {table.data.total === 1 ? "record" : "records"}
            {query && ` found for “${query}”`}
            {table.isFetching && " · Loading…"}
          </p>
          <div className="overflow-x-auto rounded-md border-2 border-border bg-card">
            <table className="w-full text-left text-note">
              <thead className="border-b-2 border-border">
                <tr>
                  {[
                    { key: "label", title: "Name" },
                    ...table.data.columns.map((c) => ({ key: c, title: spec.fields.find((f) => f.key === c)?.label ?? c })),
                    { key: "unverified", title: "Checked" },
                  ].map((col) => (
                    <th
                      key={col.key}
                      scope="col"
                      className="p-2"
                      aria-sort={sort === col.key ? "ascending" : sort === `-${col.key}` ? "descending" : undefined}
                    >
                      <button
                        type="button"
                        className="font-bold underline-offset-4 hover:underline"
                        onClick={() => (setSort(sort === col.key ? `-${col.key}` : col.key), setPage(1))}
                      >
                        {col.title}
                        {sort === col.key ? " ↑" : sort === `-${col.key}` ? " ↓" : ""}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-border">
                {table.data.rows.map((r) => (
                  <tr key={r.id} className="align-top hover:bg-accent">
                    <th scope="row" className="p-2 font-normal">
                      <Link href={`/admin/record?id=${encodeURIComponent(r.id)}`} className="font-bold underline-offset-4 hover:underline">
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
                    <td className="p-2 whitespace-nowrap">
                      {!r.verification || r.verification.verified + r.verification.not_verified === 0 ? (
                        "—"
                      ) : r.verification.not_verified > 0 ? (
                        <Badge tone="warn">{r.verification.not_verified} to check</Badge>
                      ) : (
                        <Badge tone="ok">All checked</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {table.data.pages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between gap-2">
              <Button type="button" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <span className="text-row-meta text-muted-foreground">
                Page {table.data.page} of {table.data.pages}
              </span>
              <Button type="button" variant="outline" disabled={page >= table.data.pages} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </nav>
          )}
        </div>
      )}
    </section>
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
