"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { formText, recordPath, staff } from "@/lib/staff/client";
import { Badge, ErrorNote, Loading } from "./parts";

/** Parts of the record page read from their own staff calls: linked records, change history, where a source is cited. */

type Row = {
  id: string;
  label: string | null;
  withdrawn: boolean;
  verification?: { verified: number; not_verified: number };
};
type Sections = {
  sections: {
    kind: string;
    label: string;
    via: string;
    count: number;
    rows: Row[];
  }[];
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

/** GET /records/{id}/sections (A5): the records that hang on this one, by section, and its images. */
export function LinkedRecords({ id }: { id: string }) {
  const q = useQuery({
    queryKey: ["staff", "record", id, "sections"],
    queryFn: () => staff<Sections>(recordPath(id, "/sections")),
  });
  if (q.isPending) return <Loading label="Loading linked records…" />;
  if (q.error) return <ErrorNote error={q.error} />;
  const { sections, images } = q.data;
  if (sections.length === 0 && images.length === 0) return null;
  return (
    <section aria-labelledby="linked-records" className="flex flex-col gap-3">
      <h2 id="linked-records" className="text-row-title font-bold">
        Linked records
      </h2>
      {sections.map((s) => (
        <div key={`${s.kind}/${s.via}`} className="flex flex-col gap-1">
          <h3 className="text-note font-bold">
            {s.label} ({s.count} live)
          </h3>
          {s.rows.length === 0 ? (
            <p className="text-row-meta text-muted-foreground">None yet.</p>
          ) : (
            <ul className="flex flex-col gap-1 text-note">
              {s.rows.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center gap-2">
                  <Link className="underline" href={recordHref(row.id)}>
                    {row.label ?? row.id}
                  </Link>
                  {row.withdrawn && <Badge tone="bad">Withdrawn</Badge>}
                  {!!row.verification?.not_verified && <Badge tone="warn">? {row.verification.not_verified} awaiting a checker</Badge>}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
      {images.length > 0 && (
        <div className="flex flex-col gap-1">
          <h3 className="text-note font-bold">Images ({images.length})</h3>
          <ul className="flex flex-col gap-1 text-note">
            {images.map((img, i) => {
              const text = img.label ?? (readable(img.description) || readable(img.role_label ?? img.role) || img.id || "Image");
              return (
                <li key={img.id ?? i} className="flex flex-wrap items-center gap-2">
                  {img.id ? (
                    <Link className="underline" href={recordHref(img.id)}>
                      {text}
                    </Link>
                  ) : (
                    text
                  )}
                  {img.withdrawn && <Badge tone="bad">Withdrawn</Badge>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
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

/** GET /records/{id}/cited-by (A30): for a source, every record and field that cites it. */
export function CitedBy({ id }: { id: string }) {
  const q = useQuery({
    queryKey: ["staff", "record", id, "cited-by"],
    queryFn: () => staff<CitedBy>(recordPath(id, "/cited-by")),
  });
  if (q.isPending) return <Loading label="Loading where this source is cited…" />;
  if (q.error) return <ErrorNote error={q.error} />;
  const d = q.data;
  return (
    <section aria-labelledby="cited-by" className="flex flex-col gap-2">
      <h2 id="cited-by" className="text-row-title font-bold">
        Cited by {d.total} record(s)
      </h2>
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
