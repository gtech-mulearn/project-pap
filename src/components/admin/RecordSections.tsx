"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui";
import { formText, recordPath, staff, type KindSpec, type NextOffer, type RecordDetail } from "@/lib/staff/client";
import { splitLabel } from "./catalogue";
import { NextOffers } from "./NewRecord";
import { Badge, ErrorNote, Loading, ReasonAction, useKinds, withAccepted } from "./parts";
import { RecordForm } from "./RecordForm";
import { cellText } from "./RecordFinder";
import { VerifyPreview, VerifyReport, useBulkVerify } from "./UnverifiedQueue";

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

const recordHref = (id: string) => `/admin/record?id=${encodeURIComponent(id)}`;

/** A value as read: a `{en, ml}` text by its English, anything else as text. */
export function readable(v: unknown): string {
  if (v && typeof v === "object" && "en" in v) return formText((v as { en: unknown }).en);
  return formText(v);
}

const changeText = (c: Change) => (c ? (c.label ?? (readable(c.value) || "—")) : "—");

const CHANGE_WORDS: Record<string, string> = {
  added: "Added",
  changed: "Changed",
  cleared: "Cleared",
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
 * link filled in by the server), correct, withdraw or restore a row. Any other section only links back to this record
 * (a front's House terms, a place's works): it is read only here, and its records are changed on their own pages.
 */
export function SectionPanel({ parent, section, spec, own, editing }: { parent: string; section: Section; spec?: KindSpec; own: boolean; editing: boolean }) {
  const kinds = useKinds();
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [next, setNext] = useState<{ id: string; next: NextOffer[] } | null>(null);
  const [open, setOpen] = useState<{ row: SectionRow; what: "edit" | "withdraw" | "restore" } | null>(null);
  const name = splitLabel(section.label).name;
  const fields = spec?.fields ?? [];
  const columns = section.columns.filter((c) => c !== section.via);
  const changeable = own && editing;
  const reload = () => queryClient.invalidateQueries({ queryKey: ["staff"] });
  const bulk = (section.kind === "contest" && section.via === "election_id") || (section.kind === "ward" && section.via === "local_body_id");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-note text-muted-foreground">
          {section.count} live {section.count === 1 ? "record" : "records"}
          {!own && `. Read only here: these records name this one as “${fields.find((f) => f.key === section.via)?.label ?? section.via}”. Open one to change it.`}
        </p>
        {changeable && spec?.can_create && !adding && (
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => (setAdding(true), setNext(null), setOpen(null))}>
              + Add {name.toLowerCase()}
            </Button>
            {bulk && (
              <Link className={buttonVariants({ variant: "outline" })} href={`/admin/new?${new URLSearchParams({ kind: section.kind, field: section.via, parent, bulk: "1" })}`}>
                Add many at once
              </Link>
            )}
          </div>
        )}
      </div>

      {next && kinds.data && <NextOffers saved={next} kinds={kinds.data} />}
      {adding && spec && (
        <Box title={`Add ${name.toLowerCase()}`} onClose={() => setAdding(false)}>
          <RecordForm
            kind={spec}
            parent={{ id: parent, field: section.via }}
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
        <Box title={`Correct ${open.row.label ?? open.row.id}`} onClose={() => setOpen(null)}>
          <RowEdit id={open.row.id} spec={spec} onSaved={async () => (toast.success("Correction saved. It shows a ? until a checker verifies it."), setOpen(null), await reload())} />
        </Box>
      )}
      {open && open.what !== "edit" && <RowReason row={open.row} what={open.what} onCancel={() => setOpen(null)} onDone={async () => (toast.success("Saved."), setOpen(null), await reload())} />}

      {section.rows.length === 0 ? (
        <p className="text-note text-muted-foreground">None yet.</p>
      ) : (
        <div className="relative overflow-x-auto rounded-md border-2 border-border bg-card">
          <table className="w-full text-left text-note">
            <thead className="border-b-2 border-border">
              <tr>
                <th scope="col" className="p-2">
                  Name
                </th>
                {columns.map((c) => (
                  <th key={c} scope="col" className="p-2">
                    {fields.find((f) => f.key === c)?.label ?? c}
                  </th>
                ))}
                <th scope="col" className="p-2">
                  Status
                </th>
                {changeable && (
                  <th scope="col" className="p-2">
                    <span className="sr-only">Change</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-border">
              {section.rows.map((row) => (
                <tr key={row.id} className="align-top">
                  <th scope="row" className="p-2 font-normal">
                    <Link className="font-bold underline" href={recordHref(row.id)}>
                      {row.label ?? row.id}
                    </Link>
                    {row.withdrawn && (
                      <span className="ml-2">
                        <Badge tone="bad">Withdrawn</Badge>
                      </span>
                    )}
                  </th>
                  {columns.map((c) => (
                    <td key={c} className="p-2">
                      {cellText(row.values?.[c])}
                    </td>
                  ))}
                  <td className="p-2 whitespace-nowrap">
                    {row.verification?.not_verified ? <Badge tone="warn">? {row.verification.not_verified} not verified yet</Badge> : row.verification?.verified ? <Badge tone="ok">✓ Verified</Badge> : "—"}
                  </td>
                  {changeable && (
                    <td className="p-2 whitespace-nowrap">
                      {row.withdrawn ? (
                        <Button variant="ghost" size="back" onClick={() => (setAdding(false), setOpen({ row, what: "restore" }))}>
                          Restore
                        </Button>
                      ) : (
                        <>
                          {spec && (
                            <Button variant="ghost" size="back" onClick={() => (setAdding(false), setOpen({ row, what: "edit" }))}>
                              Edit
                            </Button>
                          )}
                          <Button variant="ghost" size="back" onClick={() => (setAdding(false), setOpen({ row, what: "withdraw" }))}>
                            Withdraw
                          </Button>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {section.count > section.rows.length && <p className="text-row-meta text-muted-foreground">Showing {section.rows.length} of {section.count}.</p>}
    </div>
  );
}

/** A form opened inside a section, with a Close button. */
export function Box({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3 rounded-md border-2 border-foreground bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-row-title font-bold">{title}</h3>
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      </div>
      {children}
    </section>
  );
}

/** A section row's correction form: the row's full record is read first (GET /records/{id}). */
export function RowEdit({ id, spec, onSaved }: { id: string; spec: KindSpec; onSaved: () => void }) {
  const q = useQuery({ queryKey: ["staff", "record", id], queryFn: () => staff<RecordDetail>(recordPath(id)) });
  if (q.isPending) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} />;
  return <RecordForm kind={spec} record={q.data} onSaved={onSaved} />;
}

/** Withdraw or restore a section row with a reason, previewed first (§29, N17). */
export function RowReason({ row, what, onCancel, onDone }: { row: { id: string; label: string | null }; what: "withdraw" | "restore"; onCancel: () => void; onDone: () => Promise<void> }) {
  const { path, method } = what === "withdraw" ? { path: recordPath(row.id), method: "DELETE" } : { path: recordPath(row.id, "/restore"), method: "POST" };
  const save = useMutation({
    mutationFn: ({ reason, accept }: { reason: string; accept: string[] }) => staff(path, { method, body: withAccepted({ reason }, accept) }),
    onSuccess: onDone,
  });
  const title = row.label ?? row.id;
  return (
    <ReasonAction
      label={what === "withdraw" ? `Withdraw ${title}` : `Restore ${title}`}
      busyLabel="Saving…"
      busy={save.isPending}
      error={save.error}
      onCancel={onCancel}
      effect={
        what === "withdraw" ? (
          <>
            <strong>{title}</strong> will be withdrawn: it disappears from the public site, and staff can still find it and restore it at any time.
          </>
        ) : (
          <>
            <strong>{title}</strong> will be restored and shown on the public site again.
          </>
        )
      }
      onPreview={(reason) => staff(path, { method, body: { reason }, check: true })}
      onSubmit={(reason, accept) => save.mutate({ reason, accept })}
    />
  );
}

/** GET /records/{id}/history (A37): what changed on this record and its attached records, newest first, by role. */
export function RecordHistory({ id }: { id: string }) {
  const q = useQuery({
    queryKey: ["staff", "record", id, "history"],
    queryFn: () => staff<History>(recordPath(id, "/history")),
  });
  return (
    <details className="rounded-md border-2 border-border bg-card p-4">
      <summary className="cursor-pointer text-row-title font-bold">Change history{q.data ? ` (${q.data.total})` : ""}</summary>
      <div className="mt-2">
        {q.isPending ? (
          <Loading />
        ) : q.error ? (
          <ErrorNote error={q.error} />
        ) : q.data.entries.length === 0 ? (
          <p className="text-note text-muted-foreground">No changes recorded.</p>
        ) : (
          <>
            <ol className="flex flex-col gap-2 text-row-meta">
              {q.data.entries.map((e, i) => (
                <li key={`${e.claim_id ?? e.at}/${i}`}>
                  <span className="font-bold">{CHANGE_WORDS[e.change] ?? e.change}</span>
                  {e.record !== id && (
                    <>
                      {" "}
                      <Link className="underline" href={recordHref(e.record)}>
                        {e.record_label ?? e.kind_label}
                      </Link>
                    </>
                  )}
                  {e.field_label && ` · ${e.field_label}`}
                  {(e.before || e.after) && `: ${changeText(e.before)} → ${changeText(e.after)}`}
                  <span className="block text-muted-foreground">
                    {e.at.slice(0, 10)} by {e.recorded_by ?? "?"}
                    {readable(e.reason) && ` · “${readable(e.reason)}”`}
                  </span>
                </li>
              ))}
            </ol>
            {q.data.total > q.data.entries.length && (
              <p className="mt-2 text-row-meta text-muted-foreground">
                Showing the newest {q.data.entries.length} of {q.data.total} changes.
              </p>
            )}
          </>
        )}
      </div>
    </details>
  );
}

/**
 * GET /records/{id}/cited-by (A30): for a source, every record and field that cites it. A checker may verify, in one
 * step, the values these records take from this source (N42): POST /verify with each record and its citing fields.
 */
export function CitedBy({ id, canVerifyAll = false }: { id: string; canVerifyAll?: boolean }) {
  const queryClient = useQueryClient();
  const q = useQuery({
    queryKey: ["staff", "record", id, "cited-by"],
    queryFn: () => staff<CitedBy>(recordPath(id, "/cited-by")),
  });
  const verify = useBulkVerify(() => queryClient.invalidateQueries({ queryKey: ["staff"] }));
  if (q.isPending) return <Loading label="Loading where this source is cited…" />;
  if (q.error) return <ErrorNote error={q.error} />;
  const d = q.data;
  const items = d.rows.map((row) => ({ id: row.id, fields: row.fields.map((f) => f.key) }));
  return (
    <section aria-labelledby="cited-by" className="flex flex-col gap-2">
      <h2 id="cited-by" className="text-row-title font-bold">
        Cited by {d.total} record(s)
      </h2>
      {canVerifyAll && items.length > 0 && (
        <div className="flex flex-col gap-2 rounded-md border-2 border-border bg-card p-3 text-note">
          <p>Checked this source against the records below? Verify the values they take from it, in one step. You see what will be verified first.</p>
          <Button type="button" variant="outline" className="self-start" disabled={verify.busy} onClick={() => void verify.run({ items }, true)}>
            {`Preview: verify the values from this source (${items.length} ${items.length === 1 ? "record" : "records"})`}
          </Button>
          {d.total > d.rows.length && <p className="text-row-meta text-muted-foreground">Only the {d.rows.length} records listed below are included.</p>}
          {verify.preview && <VerifyPreview preview={verify.preview} busy={verify.busy} onConfirm={() => void verify.run({ items }, false)} onCancel={() => verify.setPreview(null)} />}
          {verify.result && <VerifyReport answer={verify.result} />}
          <ErrorNote error={verify.error} />
        </div>
      )}
      {d.by_kind.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {d.by_kind.map((k) => (
            <Badge key={k.kind} tone="muted">
              {k.label}: {k.records}
            </Badge>
          ))}
        </div>
      )}
      {d.rows.length > 0 && (
        <ul className="flex flex-col gap-1 text-note">
          {d.rows.map((row) => (
            <li key={row.id}>
              <Link className="underline" href={recordHref(row.id)}>
                {row.label}
              </Link>{" "}
              <span className="text-row-meta text-muted-foreground">
                ({row.kind_label}) · {row.fields.map((f) => f.label).join(", ")} · last cited {row.latest.slice(0, 10)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {d.total > d.rows.length && (
        <p className="text-row-meta text-muted-foreground">
          Showing the newest {d.rows.length} of {d.total}.
        </p>
      )}
    </section>
  );
}
