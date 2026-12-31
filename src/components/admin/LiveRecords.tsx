"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Fragment, useState } from "react";
import { consoleRoutes } from "@/lib/routes";
import { staff } from "@/lib/staff/client";
import { Button } from "./Button";
import { ChangeTable } from "./ChangeTable";
import { DataTable, WIDE } from "./DataTable";
import { FilterTabs, SearchBox } from "./kit";
import type { LiveRecord, LiveRun, Named, Notice } from "./liveData";
import { Badge, Empty, ErrorNote, Pager } from "./parts";
import { Picker } from "./Picker";
import { TableLoading } from "./Skeleton";

const PAGE = 25;
type Answer<T> = { records: T[]; total: number };
type View = "new" | "updated" | "unchanged" | "missing" | "missing_fields" | "rejected" | "duplicates";

const VIEWS: { view: View; label: string; about: string }[] = [
  { view: "new", label: "New", about: "Not in the database yet. These will be added." },
  { view: "updated", label: "Updated", about: "In the database already, with something different in the spreadsheet. Only the values shown will change." },
  { view: "unchanged", label: "Unchanged", about: "The same in both. Nothing happens to these." },
  { view: "rejected", label: "Invalid", about: "Cannot be saved. Each one says why, and how to fix it in the spreadsheet. The rest can still be imported." },
  { view: "duplicates", label: "Duplicates", about: "The same thing twice in the spreadsheet, or a person who may already be in the database. Compare them before you approve." },
  { view: "missing_fields", label: "Missing fields", about: "Rows with a needed cell left empty." },
  { view: "missing", label: "Missing records", about: "In the database, but not in the spreadsheet. They are only listed: an import never deletes anything." },
];
const OUTCOME = {
  new: { tone: "ok", label: "Will be added" },
  updated: { tone: "warn", label: "Will change" },
  unchanged: { tone: "muted", label: "Unchanged" },
  rejected: { tone: "bad", label: "Left out" },
} as const;

/** Every record of a preview, by what the import does with it. */
export function LiveRecords({ run }: { run: LiveRun }) {
  const counts: Partial<Record<View, number>> = run.summary ?? {};
  const [view, setView] = useState<View>(() => VIEWS.find((v) => counts[v.view])?.view ?? "new");
  const [tab, setTab] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ view, page: String(page), page_size: String(PAGE), ...(q && { q }), ...(tab && view !== "missing" && { tab }) }).toString();
  const list = useQuery({
    queryKey: ["staff", "live-records", run.id, params],
    queryFn: () => staff<Answer<LiveRecord | Named>>(`live-imports/${run.id}/records?${params}`).then((a) => ({ ...a, view })),
    placeholderData: keepPreviousData,
  });
  // The answer of the last view stays on screen while the next one loads; draw it as what it is.
  const answer = list.data;
  return (
    <section aria-label="Records of the preview" className="flex min-w-0 flex-col gap-3">
      <FilterTabs label="Records by result" wrap tabs={VIEWS.map((v) => ({ key: v.view, label: v.label, count: counts[v.view] ?? 0, current: v.view === view, onSelect: () => (setView(v.view), setPage(1)) }))} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-note text-muted-foreground">{VIEWS.find((v) => v.view === view)?.about}</p>
        <div className="flex flex-wrap items-center gap-2">
          {view !== "missing" && (
            <Picker className="w-full sm:w-52" label="Tab of the spreadsheet" value={tab} onChange={(t) => (setTab(t), setPage(1))} options={[{ value: "", label: "Every tab" }, ...(run.report?.tabs ?? []).map((t) => ({ value: t.tab, label: t.tab }))]} />
          )}
          <SearchBox label="Search these records" placeholder="Name or row ID" value={q} onSearch={(text) => (setQ(text), setPage(1))} />
        </div>
      </div>
      <ErrorNote error={list.error} onRetry={list.refetch} />
      {list.isPending && <TableLoading label="Loading the records…" />}
      {answer && answer.total === 0 && <Empty title={q || tab ? "Nothing matches your search" : "None"} />}
      {answer && answer.total > 0 && (
        <DataTable busy={list.isPlaceholderData} footer={<Pager page={page} size={PAGE} shown={answer.records.length} total={answer.total} noun="records" onPage={setPage} />}>
          {answer.view === "missing" ? <MissingRows records={answer.records as Named[]} /> : <Rows key={params} records={answer.records as LiveRecord[]} expanded={answer.view === "updated"} />}
        </DataTable>
      )}
    </section>
  );
}

function MissingRows({ records }: { records: Named[] }) {
  return (
    <>
      <thead>
        <tr>
          <th scope="col">Record in the database</th>
          <th scope="col">Kind</th>
        </tr>
      </thead>
      <tbody>
        {records.map((r) => (
          <tr key={r.id}>
            <th scope="row">{r.id ? <RecordLink record={r} /> : r.label}</th>
            <td>{r.kind_label}</td>
          </tr>
        ))}
      </tbody>
    </>
  );
}

const RecordLink = ({ record }: { record: Named }) => (
  <Link className="underline" href={consoleRoutes.record(record.id ?? "")} target="_blank" rel="noreferrer">
    {record.label ?? record.id}
  </Link>
);

/** `expanded`: updated records open at once, so the values stand side by side without a click. */
function Rows({ records, expanded }: { records: LiveRecord[]; expanded: boolean }) {
  const [toggled, setToggled] = useState<Set<string>>(new Set());
  const flip = (key: string) => {
    const next = new Set(toggled);
    if (!next.delete(key)) next.add(key);
    setToggled(next);
  };
  return (
    <>
      <thead>
        <tr>
          <th scope="col">Record</th>
          <th scope="col" className={WIDE}>
            Spreadsheet row
          </th>
          <th scope="col">Result</th>
          <th scope="col">
            <span className="sr-only">Details</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {records.map((r) => {
          const key = `${r.tab}-${r.row}`;
          const open = toggled.has(key) !== expanded;
          const out = OUTCOME[r.outcome];
          return (
            <Fragment key={key}>
              <tr className="align-top">
                <th scope="row">
                  <span className="font-bold">{r.label}</span>
                  {r.problems[0] && !open && <span className="block text-row-meta text-muted-foreground">{r.problems[0].problem}</span>}
                </th>
                <td className={WIDE}>
                  {r.tab}, row {r.row}
                  <span className="block text-row-meta text-muted-foreground">{r.row_key}</span>
                </td>
                <td>
                  <span className="flex flex-wrap gap-1">
                    <Badge tone={out.tone}>{out.label}</Badge>
                    {r.duplicate && <Badge tone="warn">Possible duplicate</Badge>}
                    {r.missing_field && <Badge tone="warn">Missing field</Badge>}
                  </span>
                </td>
                <td className="text-right">
                  <Button type="button" size="sm" variant="outline" aria-expanded={open} aria-label={`${open ? "Hide" : "Show"} details of ${r.label}`} onClick={() => flip(key)}>
                    {open ? "Hide" : "Details"}
                  </Button>
                </td>
              </tr>
              {open && (
                <tr>
                  <td colSpan={4}>
                    <Details record={r} />
                  </td>
                </tr>
              )}
            </Fragment>
          );
        })}
      </tbody>
    </>
  );
}

function Details({ record: r }: { record: LiveRecord }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 py-1">
      <Problems items={r.problems} />
      {r.duplicate_of.length > 0 && (
        <p>
          May be the same as:{" "}
          {r.duplicate_of.map((d, i) => (
            <Fragment key={d.id ?? i}>
              {i > 0 && ", "}
              <RecordLink record={d} />
            </Fragment>
          ))}
          . It is added as a new record and waits on the Merge people page.
        </p>
      )}
      <ChangeTable changes={r.changes} caption={`Values of ${r.label}`} isNew={r.outcome === "new" || r.outcome === "rejected"} incoming="In the spreadsheet" />
      {r.outcome === "unchanged" && r.changes.length === 0 && <p className="text-muted-foreground">Everything in this row is already in the database.</p>}
      {r.record?.id && (
        <p>
          Open the record: <RecordLink record={r.record} />
        </p>
      )}
    </div>
  );
}

/** What is wrong and how to fix it, with the cell to look at. */
export function Problems({ items }: { items: Notice[] }) {
  const notes = items.filter((p) => p.severity === "note");
  const problems = items.filter((p) => p.severity !== "note");
  return (
    <>
      {problems.length > 0 && <ProblemList items={problems} />}
      {notes.length > 0 && (
        <details>
          <summary className="cursor-pointer font-bold">Notes, nothing to do ({notes.length})</summary>
          <ul className="mt-1 list-disc pl-5 text-muted-foreground">
            {notes.map((p, i) => (
              <li key={i}>
                {p.where ? `${p.where}: ` : ""}
                {p.problem}
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

function ProblemList({ items }: { items: Notice[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((p, i) => (
        <li key={i} className="border-l-4 border-destructive pl-3">
          <strong>{p.heading}</strong>
          {(p.cell || p.column_label) && <span className="text-muted-foreground"> ({[p.column_label, p.cell && `cell ${p.cell}`].filter(Boolean).join(", ")})</span>}
          <span className="block">{p.problem}</span>
          {p.fix && <span className="block text-muted-foreground">How to fix: {p.fix}</span>}
        </li>
      ))}
    </ul>
  );
}
