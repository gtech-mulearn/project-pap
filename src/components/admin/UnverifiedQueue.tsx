"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";
import { canVerify, isoToDmy, recordPath, staff, type RecordDetail } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { categorise, kindLabel } from "./catalogue";
import { FieldInput } from "./FieldInput";
import { Crumbs, ErrorNote, Labelled, Loading, inputClass, recordTitle, useKinds } from "./parts";

type Queue = { more: boolean; records: { id: string; kind: string; unverified: number; waiting_since: string }[] };

/** POST /verify (§30, A28): what was (or would be) verified, and the records skipped with the reason. */
export type VerifyAnswer = {
  check: boolean;
  verified_records: number;
  verified_values: number;
  already_verified_values: number;
  skipped_records: number;
  more: boolean;
  /** No `kind`: the server answers only id, reason and message. */
  skipped: { id: string; reason: string; message: string }[];
};

const LIMIT = 200;
/** Rows on one page: the queue of every kind is shown 25 at a time, as each row's name and sources are read separately. */
const QUEUE_PAGE = 25;
const TABLE_PAGE = 50;
/** The most POST /verify takes at once. */
export const VERIFY_MAX = 500;

/** A row of a kind's table (GET /kinds/{kind}/records): each value carries its claim and source. */
type TableRow = {
  id: string;
  label: string | null;
  values?: Record<string, { value: unknown; verified?: boolean | null; claim_id?: string; source?: string }>;
  verification?: { verified: number; not_verified: number };
};
type Table = { rows: TableRow[]; total: number; pages: number };

/** One record waiting for a checker, as the page lists it. */
export type ToVerify = {
  id: string;
  kind: string;
  unverified: number;
  label?: string;
  waitingSince?: string;
  /** The 12-character IDs of the sources its waiting values cite. */
  sources?: string[];
  /** Field → the claim the checker sees, so a value changed meanwhile is skipped, not verified (POST /verify `expected`). */
  expected?: Record<string, string>;
};

/** A table row as a record to verify: its waiting values' sources and the claims shown. */
export function toVerify(row: TableRow, kind: string): ToVerify {
  const waiting = Object.entries(row.values ?? {}).filter(([, v]) => v.verified === false && v.claim_id);
  return {
    id: row.id,
    kind,
    label: row.label ?? undefined,
    unverified: row.verification?.not_verified ?? waiting.length,
    sources: [...new Set(waiting.map(([, v]) => v.source).filter((x): x is string => !!x))],
    expected: Object.fromEntries(waiting.map(([k, v]) => [k, v.claim_id!])),
  };
}

/**
 * The checker's work queue (§30, N42): records with values still showing ?. With a kind chosen it reads that kind's
 * table filtered to "waiting" (GET /kinds/{kind}/records?unverified=true), which names each record and its sources and
 * lets a bulk verify skip a record changed meanwhile. For every kind it reads GET /unverified (longest waiting first)
 * and looks up the names and sources of the rows shown. Tick rows, a whole page, or every record waiting.
 */
export function UnverifiedQueue({ kind }: { kind: string }) {
  const router = useRouter();
  const me = useMe();
  const kinds = useKinds();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  /** With a kind chosen: its link fields as filters (person, seat, election…), field key → record ID. */
  const [links, setLinks] = useState<Record<string, string>>({});
  const linkFilters = Object.fromEntries(Object.entries(links).filter(([, v]) => v));
  const filtered = Object.keys(linkFilters).length > 0;
  const refFields = (kinds.data?.find((k) => k.kind === kind)?.fields ?? []).filter((f) => f.type === "ref");
  const queue = useQuery({
    queryKey: ["staff", "unverified", ""],
    enabled: !kind,
    queryFn: () => staff<Queue>(`unverified?limit=${LIMIT}`),
  });
  const table = useQuery({
    queryKey: ["staff", "table", kind, "to-verify", page, linkFilters],
    enabled: !!kind,
    placeholderData: keepPreviousData,
    queryFn: () => staff<Table>(`kinds/${encodeURIComponent(kind)}/records?${new URLSearchParams({ ...linkFilters, unverified: "true", withdrawn: "false", page: String(page), page_size: String(TABLE_PAGE) })}`),
  });
  const label = (code: string) => kindLabel(kinds.data, code);
  const checker = canVerify(me);
  const source = kind ? table : queue;
  const items: ToVerify[] = kind
    ? (table.data?.rows ?? []).map((r) => toVerify(r, kind))
    : (queue.data?.records ?? []).slice((page - 1) * QUEUE_PAGE, page * QUEUE_PAGE).map((r) => ({ id: r.id, kind: r.kind, unverified: r.unverified, waitingSince: r.waiting_since }));
  const total = kind ? (table.data?.total ?? 0) : (queue.data?.records.length ?? 0);
  const pages = kind ? (table.data?.pages ?? 1) : Math.max(1, Math.ceil(total / QUEUE_PAGE));

  /** The ticked records, kept across pages, each with the claims it showed. */
  const [ticked, setTicked] = useState<Map<string, ToVerify>>(new Map());
  /** What the preview was for: the ticked records, or every record still showing ? (of this kind). */
  const [target, setTarget] = useState<"items" | "all" | null>(null);
  const { preview, setPreview, result, error, busy, run } = useBulkVerify(async () => {
    setTarget(null);
    setTicked(new Map());
    await queryClient.invalidateQueries({ queryKey: ["staff"] });
  });

  const tick = (list: ToVerify[], on: boolean) => {
    const next = new Map(ticked);
    for (const it of list) {
      if (on) next.set(it.id, it);
      else next.delete(it.id);
    }
    setTicked(next);
    setPreview(null);
  };

  const send = (what: "items" | "all", check: boolean) => {
    if (check) setTarget(what);
    const items = [...ticked.values()].map((it) => ({ id: it.id, ...(it.expected && Object.keys(it.expected).length > 0 && { expected: it.expected }) }));
    return run(what === "items" ? { items } : { all: kind ? { kind } : {} }, check);
  };

  const allOnPage = items.length > 0 && items.every((it) => ticked.has(it.id));

  return (
    <section className="flex flex-col gap-5">
      <div>
        <Crumbs items={[{ label: "To verify" }]} />
        <h1 className="text-section-title font-bold">To verify</h1>
        <p className="text-note text-muted-foreground">Records with values showing a ?. Open one to check its values against their sources, or tick several you have checked.</p>
      </div>
      <div className="max-w-xs">
        <Labelled id="queue-kind" label="Kind">
          <select
            id="queue-kind"
            className={inputClass}
            value={kind}
            onChange={(e) => {
              setTicked(new Map());
              setPreview(null);
              setPage(1);
              setLinks({});
              router.push(e.target.value ? `/admin/queue?kind=${encodeURIComponent(e.target.value)}` : "/admin/queue");
            }}
          >
            <option value="">Every kind</option>
            {kinds.data &&
              categorise(kinds.data).map((c) => (
                <optgroup key={c.id} label={c.title}>
                  {c.kinds.map((k) => (
                    <option key={k.kind} value={k.kind}>
                      {k.label}
                    </option>
                  ))}
                </optgroup>
              ))}
          </select>
        </Labelled>
      </div>
      {kind && refFields.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-note font-bold">Only records linked to</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {refFields.map((f) => (
              <FieldInput
                key={f.key}
                kind={kind}
                idPrefix="queue-filter"
                filter
                field={{ ...f, required: false }}
                value={links[f.key] ?? ""}
                values={links}
                onChange={(v) => {
                  setLinks((was) => ({ ...was, [f.key]: v }));
                  setPage(1);
                  setPreview(null);
                }}
              />
            ))}
          </div>
          {filtered && (
            <Button type="button" variant="ghost" className="self-start" onClick={() => (setLinks({}), setPage(1), setPreview(null))}>
              Clear these filters
            </Button>
          )}
        </fieldset>
      )}

      {result && <VerifyReport answer={result} />}
      <ErrorNote error={error} />
      {source.isPending && <Loading />}
      <ErrorNote error={source.error} />
      {source.data && total === 0 && <p className="text-note">Nothing is waiting: every value is verified.</p>}
      {source.data && total > 0 && (
        <>
          <p role="status" className="text-row-meta text-muted-foreground">
            {total}
            {!kind && queue.data?.more ? "+" : ""} {total === 1 ? "record" : "records"} waiting{kind ? "" : ", longest waiting first"}
            {source.isFetching && " · Loading…"}
          </p>
          {checker && (
            <div className="sticky top-0 z-10 flex flex-col gap-3 rounded-md border-2 border-border bg-card p-4">
              <p className="text-note">Verify many records at once: only after checking their values against the cited sources. You see what will be verified before anything is saved.</p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-note font-bold">{ticked.size} selected</span>
                <Button type="button" variant="outline" disabled={busy || ticked.size === 0 || ticked.size > VERIFY_MAX} onClick={() => void send("items", true)}>
                  Preview: verify selected
                </Button>
                {/* "Every record waiting" is the whole kind on the server: hidden while filtered, so it never verifies more than is shown. */}
                {!filtered && (
                  <Button type="button" variant="outline" disabled={busy} onClick={() => void send("all", true)}>
                    {kind ? `Preview: verify every ${label(kind).toLowerCase()} waiting (${total})` : "Preview: verify every record waiting"}
                  </Button>
                )}
                {ticked.size > 0 && (
                  <Button type="button" variant="ghost" disabled={busy} onClick={() => (setTicked(new Map()), setPreview(null))}>
                    Clear selection
                  </Button>
                )}
              </div>
              {filtered && <p className="text-row-meta text-muted-foreground">With filters on, tick the records to verify: “verify every one waiting” would also take records these filters hide.</p>}
              {!filtered && total > VERIFY_MAX && <p className="text-row-meta text-muted-foreground">At most {VERIFY_MAX} records are verified at once: the longest waiting first. Run it again for the rest.</p>}
              {preview && target && <VerifyPreview preview={preview} busy={busy} onConfirm={() => void send(target, false)} onCancel={() => setPreview(null)} />}
            </div>
          )}
          {checker && (
            <label className="flex items-center gap-2 text-note">
              <input type="checkbox" checked={allOnPage} onChange={(e) => tick(items, e.target.checked)} />
              Select all on this page ({items.length})
            </label>
          )}
          <ul className="flex flex-col divide-y-2 divide-border rounded-md border-2 border-border bg-card">
            {items.map((it) => (
              <li key={it.id} className="flex items-start gap-2 hover:bg-accent">
                {checker && (
                  <input type="checkbox" className="mt-4 ml-3" aria-label={`Select ${it.label ?? it.id}`} checked={ticked.has(it.id)} onChange={(e) => tick([it], e.target.checked)} />
                )}
                <QueueRow item={it} kindName={label(it.kind)} />
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between gap-2">
              <Button type="button" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <span className="text-row-meta text-muted-foreground">
                Page {page} of {pages}
              </span>
              <Button type="button" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </nav>
          )}
          {!kind && queue.data?.more && <p className="text-row-meta text-muted-foreground">Showing the {LIMIT} longest waiting; choose a kind, or verify these, to see more.</p>}
        </>
      )}
    </section>
  );
}

/** One record to verify: its name, kind, how many values wait, since when, and the sources to check them against. */
function QueueRow({ item, kindName }: { item: ToVerify; kindName: string }) {
  // The queue of every kind names no record and no source: read the record for them (the same query as its page).
  const detail = useQuery({
    queryKey: ["staff", "record", item.id],
    enabled: !item.label,
    staleTime: 60_000,
    retry: false,
    queryFn: () => staff<RecordDetail>(recordPath(item.id)),
  });
  const name = item.label ?? (detail.data ? recordTitle(detail.data) : detail.isPending ? "Loading…" : item.id);
  const sources = item.sources ?? [...new Set(detail.data?.fields.filter((f) => f.shown && !f.shown.verified && f.shown.source).map((f) => f.shown!.source!) ?? [])];
  return (
    <div className="flex flex-1 flex-col gap-1 p-3 text-note">
      <Link href={`/admin/record?id=${encodeURIComponent(item.id)}`} className="font-bold underline-offset-4 hover:underline">
        {name}
      </Link>
      <span className="text-row-meta text-muted-foreground">
        {kindName} · ? {item.unverified} not verified yet{item.waitingSince && ` · waiting since ${isoToDmy(item.waitingSince.slice(0, 10))}`}
      </span>
      {sources.length > 0 && (
        <span className="flex flex-wrap gap-x-3 text-row-meta">
          Check against:
          {sources.map((s) => (
            <a key={s} className="underline" href={`/source/${encodeURIComponent(s)}`} target="_blank" rel="noreferrer">
              source {s}
            </a>
          ))}
        </span>
      )}
    </div>
  );
}

/** POST /verify, first as a preview (?check=1), then for real; `onDone` runs after a real verify. */
export function useBulkVerify(onDone: () => Promise<void>) {
  const [preview, setPreview] = useState<VerifyAnswer | null>(null);
  const [result, setResult] = useState<VerifyAnswer | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const run = async (body: object, check: boolean) => {
    setBusy(true);
    setError(null);
    if (check) setResult(null);
    try {
      const answer = await staff<VerifyAnswer>("verify", { method: "POST", body, check });
      if (check) setPreview(answer);
      else {
        setPreview(null);
        setResult(answer);
        await onDone();
      }
    } catch (e) {
      setPreview(null);
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  return { preview, setPreview, result, error, busy, run };
}

/** A bulk verify preview with its Confirm and Cancel buttons. */
export function VerifyPreview({ preview, busy, onConfirm, onCancel }: { preview: VerifyAnswer; busy: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <section aria-label="Preview" className="flex flex-col gap-2 rounded-md border-2 border-foreground p-3 text-note">
      <p className="font-bold">Preview: nothing is saved yet.</p>
      <VerifyReport answer={preview} />
      <div className="flex gap-2">
        <Button type="button" disabled={busy || preview.verified_records === 0} onClick={onConfirm}>
          {busy ? "Verifying…" : `Confirm: verify ${preview.verified_records} ${preview.verified_records === 1 ? "record" : "records"}`}
        </Button>
        <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </section>
  );
}

/** A bulk verify's counts and the records skipped, each with the server's reason. */
export function VerifyReport({ answer }: { answer: VerifyAnswer }) {
  const done = !answer.check;
  return (
    <div role="status" className="flex flex-col gap-1 text-note">
      <p className={done ? "font-bold" : undefined}>
        {done ? "Verified" : "Will verify"}: {answer.verified_values} {answer.verified_values === 1 ? "value" : "values"} on {answer.verified_records}{" "}
        {answer.verified_records === 1 ? "record" : "records"}
        {answer.already_verified_values > 0 && ` (${answer.already_verified_values} already verified)`}.
        {answer.more && ` More records are waiting: at most ${VERIFY_MAX} are done at once.`}
      </p>
      {answer.skipped.length > 0 && (
        <>
          <p className="font-bold">
            {done ? "Skipped" : "Will be skipped"} ({answer.skipped_records}):
          </p>
          <ul className="max-h-64 list-disc overflow-y-auto pl-5">
            {answer.skipped.map((s) => (
              <li key={s.id}>
                <Link href={`/admin/record?id=${encodeURIComponent(s.id)}`} className="underline">
                  {s.id}
                </Link>
                : {s.message}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
