"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckIcon, EyeOffIcon, FileTextIcon, FolderOpenIcon, HistoryIcon, ListPlusIcon, PencilIcon, PlusIcon, RotateCcwIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "./Button";
import { formatDate } from "@/lib/dates";
import { consoleRoutes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { formText, recordPath, staff, type KindSpec, type NextOffer, type RecordDetail } from "@/lib/staff/client";
import { splitLabel } from "./catalogue";
import { NextOffers } from "./NewRecord";
import { DataTable, WIDE, rowClick } from "./DataTable";
import { ROW_CHOICES, setRows, useMenuState } from "./menuState";
import { Empty, ErrorNote, Pager, Popup, ReasonAction, shortList, useKinds, withAccepted } from "./parts";
import { RecordForm } from "./lazy";
import { cellText, shownCell, tableColumns } from "./RecordFinder";
import { ConfirmVerify, VERIFY_MAX, VerifyReport, useBulkVerify } from "./UnverifiedQueue";
import { FormSkeleton, LinesSkeleton, TableLoading } from "./Skeleton";

/** Parts of the record page read from their own staff calls: its sections, change history, where a source is cited. */

type Cell = { value: unknown; label?: string; verified?: boolean | null };
type SectionRow = {
  id: string;
  label: string | null;
  withdrawn: boolean;
  verification?: { verified: number; not_verified: number };
  values?: Record<string, Cell>;
};
export type Section = { kind: string; label: string; via: string; count: number; columns: string[]; rows: SectionRow[] };
type Sections = {
  /** The record as a table row: its worked-out columns (`status`, `money`, `totals_paise`…) sit on it. */
  record: Record<string, unknown>;
  sections: Section[];
  images: ({ id?: string; label?: string | null; withdrawn?: boolean } & Record<string, unknown>)[];
};
type Change = { label?: string | null; value: unknown } | null;
type History = {
  total: number;
  entries: {
    at: string;
    change: string;
    claim_id?: string;
    record: string;
    record_label: string | null;
    kind_label: string;
    field: string | null;
    field_label: string | null;
    before: Change;
    after: Change;
    reason: unknown;
    recorded_by: string | null;
  }[];
};
type CitedBy = {
  total: number;
  by_kind: { kind: string; label: string; records: number }[];
  rows: {
    id: string;
    kind_label: string;
    label: string;
    fields: { key: string; label: string }[];
    claims: number;
    latest: string;
  }[];
};

/** A value as read: a `{en, ml}` text by its English, anything else as text. */
export function readable(v: unknown): string {
  if (v && typeof v === "object" && "en" in v) return formText((v as { en: unknown }).en);
  return formText(v);
}

const changeText = (c: Change) => (c ? (c.label ?? (readable(c.value) || "—")) : "—");

const CHANGE_WORDS: Record<string, string> = {
  added: "Added",
  changed: "Changed",
  cleared: "Removed",
  withdrawn: "Withdrawn",
  restored: "Restored",
  verified: "Verified",
  merged: "Merged",
  merge_reversed: "Merge reversed",
};

/** GET /records/{id}/sections (A5): the record as a table row (with its worked-out columns), its sections and images. */
export function useSections(id: string) {
  return useQuery({
    queryKey: ["staff", "record", id, "sections"],
    queryFn: () => staff<Sections>(recordPath(id, "/sections")),
  });
}

/**
 * One section of a record page (N5, N8, N26): the records that hang on `parent`, as a small table. A section the console
 * knows as the parent's own (`own`) is changed right here in edit mode: add one (POST /records/{parent}/add/{kind}, the
 * link filled in by the server), correct, withdraw or restore a row, each in a pop-up. In View, `editHref` leads to that
 * mode. Any other section only links back to this record (a front's House terms, a place's works): it is read only here,
 * and its records are changed on their own pages.
 */
export function SectionPanel({ parent, section, spec, own, editing, editHref }: { parent: string; section: Section; spec?: KindSpec; own: boolean; editing: boolean; editHref?: string }) {
  const kinds = useKinds();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [next, setNext] = useState<{ id: string; next: NextOffer[] } | null>(null);
  const [open, setOpen] = useState<{ row: SectionRow; what: "edit" | "withdraw" | "restore" } | null>(null);
  const [page, setPage] = useState(1);
  const { rows: size } = useMenuState();
  const name = splitLabel(section.label).name;
  const fields = spec?.fields ?? [];
  const { shown, ml } = tableColumns(
    section.columns.filter((c) => c !== section.via),
    section.rows,
  );
  // Columns no row has a value for only take room.
  const columns = shown.filter((c) => section.rows.some((r) => cellText(r.values?.[c]) !== "—"));
  const changeable = own && editing;
  const reload = () => queryClient.invalidateQueries({ queryKey: ["staff"] });
  const bulk = (section.kind === "contest" && section.via === "election_id") || (section.kind === "ward" && section.via === "local_body_id");
  const at = Math.min(page, Math.max(1, Math.ceil(section.rows.length / size)));
  const rows = section.rows.slice((at - 1) * size, at * size);
  const linkName = fields.find((f) => f.key === section.via)?.label;

  const add = changeable && spec?.can_create && (
    <>
      {bulk && (
        <Button asChild variant="outline">
          <Link href={`/admin/new?${new URLSearchParams({ kind: section.kind, field: section.via, parent, bulk: "1" })}`}>
            <ListPlusIcon aria-hidden className="size-4" />
            Add many at once
          </Link>
        </Button>
      )}
      <Button type="button" onClick={() => (setAdding(true), setNext(null))}>
        <PlusIcon aria-hidden className="size-4" />
        Add {name.toLowerCase()}
      </Button>
    </>
  );
  const change = editHref && (
    <Button asChild variant="outline">
      <Link href={editHref} scroll={false}>
        <PencilIcon aria-hidden className="size-4" />
        Add or change
      </Link>
    </Button>
  );

  return (
    <div className="flex flex-col gap-4">
      {next && kinds.data && <NextOffers saved={next} kinds={kinds.data} />}
      {section.rows.length === 0 ? (
        <Empty
          icon={FolderOpenIcon}
          title={`No ${name.toLowerCase()} yet`}
          hint={own ? undefined : `A ${name.toLowerCase()} shows here when its own page names this record${linkName ? ` as “${splitLabel(linkName).name}”` : ""}.`}
        >
          {add || change || null}
        </Empty>
      ) : (
        <>
          {(add || change || !own) && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-note text-muted-foreground">{own ? "" : "These records name this one. Open a row to change it."}</p>
              <div className="flex flex-wrap gap-2">
                {add}
                {change}
              </div>
            </div>
          )}
          <DataTable
            footer={
              <>
                {section.rows.length > ROW_CHOICES[0] && (
                  <Pager page={at} size={size} shown={rows.length} total={section.rows.length} noun="records" onPage={setPage} sizes={ROW_CHOICES} onSize={(n) => (setRows(n), setPage(1))} />
                )}
                {section.count > section.rows.length && (
                  <p className="text-row-meta text-muted-foreground">
                    These are the first {section.rows.length} of {section.count.toLocaleString("en-IN")}.{" "}
                    <Link className="underline" href={`/admin?${new URLSearchParams({ kind: section.kind, [section.via]: parent })}`}>
                      See them all
                    </Link>
                  </p>
                )}
              </>
            }
          >
            <thead>
              <tr>
                <th scope="col">Name</th>
                {columns.map((c, i) => {
                  const label = fields.find((f) => f.key === c)?.label ?? c;
                  return (
                    <th key={c} scope="col" title={label} className={i < 2 ? WIDE : "hidden min-[90rem]:table-cell"}>
                      {splitLabel(label).name}
                    </th>
                  );
                })}
                <th scope="col">Status</th>
                {changeable && (
                  <th scope="col">
                    <span className="sr-only">Change</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="cursor-pointer" onClick={rowClick(() => router.push(consoleRoutes.record(row.id)))}>
                  <th scope="row" className="min-w-40 [overflow-wrap:anywhere]">
                    <Link className="font-bold underline-offset-4 hover:underline" href={consoleRoutes.record(row.id)}>
                      {row.label ?? "Unnamed record"}
                    </Link>
                    {ml && cellText(row.values?.[ml]) !== "—" && (
                      <span lang="ml" className="block text-muted-foreground">
                        {cellText(row.values?.[ml])}
                      </span>
                    )}
                  </th>
                  {columns.map((c, i) => (
                    <td key={c} className={i < 2 ? WIDE : "hidden min-[90rem]:table-cell"}>
                      {shownCell(
                        row.values?.[c],
                        fields.find((f) => f.key === c),
                      )}
                    </td>
                  ))}
                  <td className="whitespace-nowrap">
                    {row.withdrawn ? (
                      <span className="text-destructive">Withdrawn</span>
                    ) : row.verification?.not_verified ? (
                      <span className="rounded-xs bg-verify px-1.5 text-row-meta font-bold text-foreground">{row.verification.not_verified} to verify</span>
                    ) : row.verification?.verified ? (
                      <span className="inline-flex items-center gap-1.5">
                        <CheckIcon aria-hidden className="size-4" />
                        Verified
                      </span>
                    ) : (
                      <span className="text-muted-foreground">No values</span>
                    )}
                  </td>
                  {changeable && (
                    <td className="w-24 whitespace-nowrap">
                      <RowButtons name={row.label ?? "this record"} withdrawn={row.withdrawn} canEdit={!!spec} onPick={(what) => setOpen({ row, what })} />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </DataTable>
        </>
      )}

      {adding && spec && (
        <Box title={`Add ${name.toLowerCase()}`} description="It is linked to this record automatically. Nothing is saved until you confirm the preview." onClose={() => setAdding(false)}>
          <RecordForm
            kind={spec}
            parent={{ id: parent, field: section.via }}
            onCancel={() => setAdding(false)}
            onAnother={() => {
              toast.success(`${name} added. Its source and reason are kept for the next one.`);
              void reload();
            }}
            onSaved={async (id, answer) => {
              toast.success(`${name} added. Its values show a ? until a checker verifies them.`);
              setAdding(false);
              if (answer.next?.length) setNext({ id, next: answer.next });
              await reload();
            }}
          />
        </Box>
      )}
      {open && open.what === "edit" && spec && (
        <Box title={`Correct ${open.row.label ?? name.toLowerCase()}`} onClose={() => setOpen(null)}>
          <RowEdit
            id={open.row.id}
            spec={spec}
            onCancel={() => setOpen(null)}
            onSaved={async () => (toast.success("Correction saved. It shows a ? until a checker verifies it."), setOpen(null), await reload())}
          />
        </Box>
      )}
      {open && open.what !== "edit" && <RowReason row={open.row} what={open.what} onCancel={() => setOpen(null)} onDone={async () => (setOpen(null), await reload())} />}
    </div>
  );
}

/** What an editor may do with one row: edit and withdraw, or restore a withdrawn one. */
export function RowButtons({ name, withdrawn, canEdit, onPick }: { name: string; withdrawn?: boolean; canEdit: boolean; onPick: (what: "edit" | "withdraw" | "restore") => void }) {
  const button = (what: "edit" | "withdraw" | "restore", label: string, Icon: LucideIcon) => (
    <Button size="icon" type="button" variant="ghost" className={what === "withdraw" ? "text-destructive" : undefined} title={label} aria-label={`${label} ${name}`} onClick={() => onPick(what)}>
      <Icon aria-hidden className="size-4" />
    </Button>
  );
  return (
    <span className="inline-flex">
      {withdrawn ? (
        button("restore", "Restore", RotateCcwIcon)
      ) : (
        <>
          {canEdit && button("edit", "Edit", PencilIcon)}
          {button("withdraw", "Withdraw", EyeOffIcon)}
        </>
      )}
    </span>
  );
}

/** A form opened over the record page; a click outside does not close it. */
export function Box({ title, description = "Nothing is saved until you confirm.", onClose, children }: { title: string; description?: string; onClose: () => void; children: ReactNode }) {
  return (
    <Popup form title={title} description={description} busy={false} onClose={onClose}>
      {children}
    </Popup>
  );
}

/** A section row's correction form: the row's full record is read first (GET /records/{id}). */
export function RowEdit({ id, spec, onSaved, onCancel }: { id: string; spec: KindSpec; onSaved: () => void; onCancel?: () => void }) {
  const q = useQuery({ queryKey: ["staff", "record", id], queryFn: () => staff<RecordDetail>(recordPath(id)) });
  if (q.isPending) return <FormSkeleton />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refetch} />;
  return <RecordForm kind={spec} record={q.data} onSaved={onSaved} onCancel={onCancel} />;
}

/** Withdraw or restore a section row with a reason, previewed first (§29, N17). */
export function RowReason({ row, what, onCancel, onDone }: { row: { id: string; label: string | null }; what: "withdraw" | "restore"; onCancel: () => void; onDone: () => Promise<void> }) {
  const { path, method } = what === "withdraw" ? { path: recordPath(row.id), method: "DELETE" } : { path: recordPath(row.id, "/restore"), method: "POST" };
  const save = useMutation({
    mutationFn: ({ reason, accept }: { reason: string; accept: string[] }) => staff(path, { method, body: withAccepted({ reason }, accept) }),
    onSuccess: async () => {
      toast.success(what === "withdraw" ? "Withdrawn. It is no longer on the public site." : "Restored to the public site.");
      await onDone();
    },
  });
  const title = row.label ?? "this record";
  return (
    <Popup
      title={what === "withdraw" ? `Withdraw ${title}?` : `Restore ${title}?`}
      description={what === "withdraw" ? "It disappears from the public site. Nothing is deleted, and you can restore it at any time." : "It is shown on the public site again."}
      busy={save.isPending}
      onClose={onCancel}
    >
      <ReasonAction
        label={what === "withdraw" ? "Withdraw" : "Restore"}
        danger={what === "withdraw"}
        busyLabel="Saving…"
        busy={save.isPending}
        error={save.error}
        onCancel={onCancel}
        effect={
          <>
            <strong>{title}</strong> will be {what === "withdraw" ? "hidden from the public site" : "shown on the public site again"}.
          </>
        }
        onPreview={(reason) => staff(path, { method, body: { reason }, check: true })}
        onSubmit={(reason, accept) => save.mutate({ reason, accept })}
      />
    </Popup>
  );
}

const HISTORY_SHOWN = 10;

/** GET /records/{id}/history (A37): what changed on this record and its attached records, newest first, by role. */
export function RecordHistory({ id }: { id: string }) {
  const [limit, setLimit] = useState(HISTORY_SHOWN);
  const q = useQuery({
    queryKey: ["staff", "record", id, "history"],
    queryFn: () => staff<History>(recordPath(id, "/history")),
  });
  if (q.isPending) return <LinesSkeleton lines={6} />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refetch} />;
  const { entries, total } = q.data;
  if (entries.length === 0) return <Empty icon={HistoryIcon} title="No changes recorded" />;
  return (
    <section aria-label="Change history" className="rounded-md border border-border bg-card p-4 text-note">
      <ol className="flex flex-col">
        {entries.slice(0, limit).map((e, i, shown) => (
          <li key={`${e.claim_id ?? e.at}/${i}`} className="relative flex gap-4 pb-5 last:pb-0">
            {i < shown.length - 1 && <span aria-hidden className="absolute top-3 bottom-0 left-1.25 w-0.5 bg-line" />}
            <span aria-hidden className={cn("relative mt-1.5 size-3 shrink-0 rounded-full border border-foreground", e.change === "verified" ? "bg-foreground" : "bg-secondary")} />
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <p>
                <strong>
                  {CHANGE_WORDS[e.change] ?? e.change}
                  {e.field_label && `: ${splitLabel(e.field_label).name === "Name" ? e.field_label : splitLabel(e.field_label).name}`}
                </strong>
                {e.record !== id && (
                  <>
                    {" on "}
                    <Link className="underline underline-offset-4" href={consoleRoutes.record(e.record)}>
                      {e.record_label ?? splitLabel(e.kind_label).name}
                    </Link>
                  </>
                )}
              </p>
              {(e.before || e.after) && (
                <p>
                  {e.before && <s className="text-muted-foreground">{changeText(e.before)}</s>}
                  {e.before && e.after && <span aria-label="became"> → </span>}
                  {e.after && changeText(e.after)}
                </p>
              )}
              <p className="text-row-meta text-muted-foreground">
                {formatDate(e.at.slice(0, 10), "en")}
                {e.recorded_by && ` by ${e.recorded_by}`}
                {readable(e.reason) && ` · “${readable(e.reason)}”`}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {entries.length > limit && (
        <Button type="button" variant="outline" className="mt-4" onClick={() => setLimit(limit + 20)}>
          Show older
        </Button>
      )}
      {limit >= entries.length && total > entries.length && (
        <p className="mt-4 text-row-meta text-muted-foreground">
          These are the newest {entries.length} of {total.toLocaleString("en-IN")} changes.
        </p>
      )}
    </section>
  );
}

/**
 * GET /records/{id}/cited-by (A30): for a source, every record and field that cites it. A checker may verify, in one
 * step, the values these records take from this source (N42): POST /verify with each record and its citing fields.
 */
export function CitedBy({ id, canVerifyAll = false }: { id: string; canVerifyAll?: boolean }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [page, setPage] = useState(1);
  const { rows: size } = useMenuState();
  const q = useQuery({
    queryKey: ["staff", "record", id, "cited-by"],
    queryFn: () => staff<CitedBy>(recordPath(id, "/cited-by")),
  });
  const verify = useBulkVerify(() => queryClient.invalidateQueries({ queryKey: ["staff"] }));
  if (q.isPending) return <TableLoading label="Loading where this source is cited…" />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refetch} />;
  const d = q.data;
  if (d.rows.length === 0) return <Empty icon={FileTextIcon} title="Nothing cites this source yet" hint="Records that take a value from this document are listed here." />;
  const items = d.rows.slice(0, VERIFY_MAX).map((row) => ({ id: row.id, fields: row.fields.map((f) => f.key) }));
  const names = new Map(d.rows.map((row) => [row.id, row.label]));
  const at = Math.min(page, Math.max(1, Math.ceil(d.rows.length / size)));
  const rows = d.rows.slice((at - 1) * size, at * size);
  return (
    <section aria-label="Cited by" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-note text-muted-foreground">{d.by_kind.map((k) => `${splitLabel(k.label).name} ${k.records.toLocaleString("en-IN")}`).join(" · ")}</p>
        {canVerifyAll && (
          <Button type="button" disabled={verify.busy} onClick={() => void verify.run({ items }, true)}>
            <CheckIcon aria-hidden className="size-4" />
            {verify.busy && !verify.preview ? "Checking…" : "Verify the values from this source"}
          </Button>
        )}
      </div>
      {verify.result && (
        <div className="notice-ok p-3">
          <VerifyReport answer={verify.result} names={names} />
        </div>
      )}
      <ErrorNote error={verify.error} />
      {verify.preview && (
        <ConfirmVerify preview={verify.preview} names={names} everything busy={verify.busy} onConfirm={() => void verify.run({ items }, false)} onCancel={() => verify.setPreview(null)} />
      )}
      <DataTable
        footer={
          <>
            {d.rows.length > ROW_CHOICES[0] && (
              <Pager page={at} size={size} shown={rows.length} total={d.rows.length} noun="records" onPage={setPage} sizes={ROW_CHOICES} onSize={(n) => (setRows(n), setPage(1))} />
            )}
            {d.total > d.rows.length && (
              <p className="text-row-meta text-muted-foreground">
                These are the newest {d.rows.length} of {d.total.toLocaleString("en-IN")} records{canVerifyAll && "; only these are verified in one step"}.
              </p>
            )}
          </>
        }
      >
        <thead>
          <tr>
            <th scope="col">Record</th>
            <th scope="col">Values it takes from here</th>
            <th scope="col" className={WIDE}>
              Last cited
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="cursor-pointer" onClick={rowClick(() => router.push(consoleRoutes.record(row.id)))}>
              <th scope="row" className="[overflow-wrap:anywhere]">
                <Link className="font-bold underline-offset-4 hover:underline" href={consoleRoutes.record(row.id)}>
                  {row.label}
                </Link>
                <span className="block text-row-meta text-muted-foreground">{splitLabel(row.kind_label).name}</span>
              </th>
              <td>{shortList(row.fields.map((f) => f.label), 4)}</td>
              <td className={cn(WIDE, "whitespace-nowrap")}>{formatDate(row.latest.slice(0, 10), "en")}</td>
            </tr>
          ))}
        </tbody>
      </DataTable>
    </section>
  );
}
