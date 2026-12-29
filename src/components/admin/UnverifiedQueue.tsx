"use client";

import { keepPreviousData, queryOptions, useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDownIcon, ExternalLinkIcon, FilterIcon, LayoutGridIcon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "./Button";
import { FilterTabs, PageHeader, SearchBox } from "./kit";
import { canVerify, isoToDmy, recordPath, staff, type RecordDetail } from "@/lib/staff/client";
import { cn } from "@/lib/utils";
import { useMe } from "./AdminShell";
import { kindLabel, splitLabel } from "./catalogue";
import { useOverview } from "./Dashboard";
import { DataTable, WIDE } from "./DataTable";
import { FieldInput } from "./FieldInput";
import { ROW_CHOICES, setRows, useMenuState } from "./menuState";
import { ErrorNote, Pager, Popup, SelectionBar, recordTitle, useKinds, useRecordTitle, Empty } from "./parts";
import { shownText } from "./shownText";
import { LinesSkeleton, TableLoading } from "./Skeleton";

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
/** The most rows a page of every kind shows: each row's name and sources are read separately (backend issue #101). */
const QUEUE_ROWS_MAX = 50;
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

/** The same for a row of the queue of every kind, which names no record: read from the record itself. */
export function fromRecord(row: Queue["records"][number], record: RecordDetail | undefined): ToVerify {
  const item: ToVerify = { id: row.id, kind: row.kind, unverified: row.unverified, waitingSince: row.waiting_since };
  if (!record) return item;
  const waiting = record.fields.filter((f) => f.shown && !f.shown.verified);
  const title = recordTitle(record);
  return {
    ...item,
    label: title === record.id ? undefined : title,
    sources: [...new Set(waiting.map((f) => f.shown!.source).filter((x): x is string => !!x))],
    expected: Object.fromEntries(waiting.map((f) => [f.key, f.shown!.claim_id])),
  };
}

/** How long a value has waited: "Today", "1 day", "12 days". */
export function waitedFor(since: string, now: number): string {
  const days = Math.floor((now - Date.parse(since)) / 86_400_000);
  return days < 1 ? "Today" : `${days.toLocaleString("en-IN")} ${days === 1 ? "day" : "days"}`;
}

/** The same query as the record's own page and useRecordTitle. */
const recordQuery = (id: string) =>
  queryOptions({ queryKey: ["staff", "record", id], staleTime: 60_000, retry: false, queryFn: () => staff<RecordDetail>(recordPath(id)) });

const num = (n: number) => n.toLocaleString("en-IN");

/** The record to check after this one: the next waiting on the page. */
export function after(items: ToVerify[], one: ToVerify): ToVerify | undefined {
  const at = items.findIndex((it) => it.id === one.id);
  return at < 0 ? undefined : items[at + 1];
}

/**
 * The checker's work queue (§30, N42): records with values still showing ?. Verify opens one record's waiting
 * values beside their sources to confirm; ticked records are verified together after a preview. With a kind chosen it reads that kind's
 * table filtered to "waiting" (GET /kinds/{kind}/records?unverified=true). For every kind it reads GET /unverified
 * (longest waiting first) and then each record shown, for its name and sources. Either way the claims seen go with
 * the verify, so a record changed meanwhile is skipped. The page, search and filters are in the address, so Back works.
 */
export function UnverifiedQueue({ kind }: { kind: string }) {
  const me = useMe();
  const kinds = useKinds();
  const queryClient = useQueryClient();
  const router = useRouter();
  const address = useSearchParams();
  const page = Math.max(1, Math.floor(Number(address.get("page"))) || 1);
  const q = kind ? (address.get("q") ?? "") : "";
  const [filtersOpen, setFiltersOpen] = useState(false);
  /** The record whose Verify button was pressed. */
  const [one, setOne] = useState<ToVerify | null>(null);
  const { rows } = useMenuState();
  const sizes = kind ? ROW_CHOICES : ROW_CHOICES.filter((n) => n <= QUEUE_ROWS_MAX);
  const size = Math.min(rows, sizes[sizes.length - 1]);
  const refFields = (kinds.data?.find((k) => k.kind === kind)?.fields ?? []).filter((f) => f.type === "ref");
  /** With a kind chosen: its link fields as filters (person, seat, election…), field key → record ID. */
  const links = Object.fromEntries([...address].filter(([key, v]) => v && kind && !["kind", "page", "q"].includes(key)));
  const filterCount = Object.keys(links).length;
  const narrowed = filterCount > 0 || q !== "";
  const queue = useQuery({
    queryKey: ["staff", "unverified", ""],
    enabled: !kind,
    queryFn: () => staff<Queue>(`unverified?limit=${LIMIT}`),
  });
  const table = useQuery({
    queryKey: ["staff", "table", kind, "to-verify", page, size, q, links],
    enabled: !!kind,
    placeholderData: keepPreviousData,
    queryFn: () => staff<Table>(`kinds/${encodeURIComponent(kind)}/records?${new URLSearchParams({ ...links, ...(q && { q }), unverified: "true", withdrawn: "false", page: String(page), page_size: String(size) })}`),
  });
  const queued = kind ? [] : (queue.data?.records ?? []).slice((page - 1) * size, page * size);
  const records = useQueries({ queries: queued.map((r) => recordQuery(r.id)) });
  const name = (code: string) => splitLabel(kindLabel(kinds.data, code)).name;
  const checker = canVerify(me);
  const source = kind ? table : queue;
  const items: ToVerify[] = kind ? (table.data?.rows ?? []).map((r) => toVerify(r, kind)) : queued.map((r, i) => fromRecord(r, records[i]?.data));
  const total = kind ? (table.data?.total ?? 0) : (queue.data?.records.length ?? 0);

  /** The ticked records, kept across pages, each with the claims it showed. */
  const [ticked, setTicked] = useState<Map<string, ToVerify>>(new Map());
  /** What the preview was for: the ticked records, or every record still showing ? (of this kind). */
  const [target, setTarget] = useState<"items" | "all" | null>(null);
  /** The names of the records last sent, for the ones the server skips (it answers only their IDs). */
  const [names, setNames] = useState<Map<string, string>>(new Map());
  const { preview, setPreview, result, error, busy, run } = useBulkVerify(async () => {
    setTarget(null);
    setTicked(new Map());
    await queryClient.invalidateQueries({ queryKey: ["staff"] });
  });

  // The outcome is written above the table: bring it into view.
  const outcome = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (result || error) outcome.current?.scrollIntoView({ block: "center" });
  }, [result, error]);

  const tick = (list: ToVerify[], on: boolean) => {
    const next = new Map(ticked);
    for (const it of list) {
      if (on) next.set(it.id, it);
      else next.delete(it.id);
    }
    setTicked(next);
  };
  const hrefOf = (next: Record<string, string>, to = 1) => {
    const p = new URLSearchParams({ ...(kind && { kind }), ...Object.fromEntries(Object.entries(next).filter(([, v]) => v)), ...(to > 1 && { page: String(to) }) });
    return `/admin/queue${p.size ? `?${p}` : ""}`;
  };
  const filter = (next: Record<string, string>) => {
    setTicked(new Map()); // a filter can hide ticked rows: nothing unseen is verified
    router.push(hrefOf({ ...next, q }), { scroll: false });
  };
  const search = (words: string) => {
    setTicked(new Map());
    (q ? router.replace : router.push)(hrefOf({ ...links, q: words }), { scroll: false });
  };
  const setPage = (to: number) => router.push(hrefOf({ ...links, q }, to), { scroll: false });

  // The last page empties as its records are verified: go to the last page there is.
  const last = Math.max(1, Math.ceil(total / size));
  const past = source.data && !source.isPlaceholderData && page > last ? hrefOf({ ...links, q }, last) : null;
  useEffect(() => {
    if (past) router.replace(past, { scroll: false });
  }, [past, router]);

  const send = (what: "items" | "all", check: boolean) => {
    if (check) {
      setTarget(what);
      setNames(new Map([...items, ...ticked.values()].flatMap((it) => (it.label ? [[it.id, it.label] as const] : []))));
    }
    const chosen = [...ticked.values()].map((it) => ({ id: it.id, ...(it.expected && Object.keys(it.expected).length > 0 && { expected: it.expected }) }));
    return run(what === "items" ? { items: chosen } : { all: kind ? { kind } : {} }, check);
  };

  const tickedHere = items.filter((it) => ticked.has(it.id)).length;

  return (
    <section className="flex flex-col gap-4">
      <PageHeader crumbs={[{ label: "To verify" }]} title="To verify" description={checker ? "Press Verify to see a record's new values, compare them with the source, then confirm." : "Records with values a checker still has to confirm."}>
        {/* "Every record waiting" is the whole kind on the server: hidden while filtered, so it never verifies more than is shown. */}
        {checker && total > 0 && !narrowed && (
          <Button type="button" variant="outline" disabled={busy} onClick={() => void send("all", true)}>
            {kind ? `Verify every ${name(kind).toLowerCase()}` : "Verify everything"}
          </Button>
        )}
      </PageHeader>

      <KindTabs kind={kind} />

      {kind && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <SearchBox label={`Search ${name(kind).toLowerCase()} waiting for a checker`} placeholder="Search by any word" value={q} onSearch={search} />
            {refFields.length > 0 && (
            <Button type="button" variant="outline" aria-expanded={filtersOpen} aria-controls="queue-filters" onClick={() => setFiltersOpen(!filtersOpen)}>
              <FilterIcon className="size-4" />
              Filters{filterCount > 0 && ` (${filterCount})`}
            </Button>
            )}
            {filterCount > 0 && (
              <Button type="button" variant="ghost" onClick={() => filter({})}>
                Clear filters
              </Button>
            )}
          </div>
          <fieldset id="queue-filters" hidden={!filtersOpen || refFields.length === 0} className="rounded-md border border-border bg-card p-4">
            <legend className="sr-only">Only records linked to</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {refFields.map((f) => (
                <FieldInput
                  key={f.key}
                  kind={kind}
                  idPrefix="queue-filter"
                  filter
                  field={{ ...f, required: false }}
                  value={links[f.key] ?? ""}
                  values={links}
                  onChange={(v) => filter({ ...links, [f.key]: v })}
                />
              ))}
            </div>
          </fieldset>
        </div>
      )}

      <div ref={outcome} className="empty:hidden">
        {result && (
          <div className="notice-ok p-3">
            <VerifyReport answer={result} names={names} />
          </div>
        )}
        <ErrorNote error={error} />
      </div>
      <ErrorNote error={source.error} onRetry={source.refetch} />
      {source.isPending && <TableLoading />}
      {source.data && total === 0 && (
        <Empty title={narrowed ? "No waiting record matches." : "Nothing is waiting here: every value is verified."} hint={narrowed ? "Try another word or filter." : undefined}>
          {narrowed && (
            <Button type="button" variant="outline" onClick={() => router.push(hrefOf({}), { scroll: false })}>
              Show all
            </Button>
          )}
        </Empty>
      )}
      {source.data && total > 0 && (
        <DataTable
          busy={source.isPlaceholderData}
          footer={
            <>
              <Pager page={page} size={size} shown={items.length} total={!kind && queue.data?.more ? `${total}+` : total} noun="records" onPage={setPage} sizes={sizes} onSize={setRows} />
              {!kind && queue.data?.more && <p className="text-row-meta text-muted-foreground">These are the {LIMIT} waiting longest. Choose a kind above to see all of its records.</p>}
            </>
          }
        >
          <thead>
                <tr>
                  {checker && (
                    <th scope="col" className="w-12">
                      <input
                        type="checkbox"
                        aria-label={`Select all ${items.length} on this page`}
                        checked={tickedHere === items.length}
                        ref={(box) => {
                          if (box) box.indeterminate = tickedHere > 0 && tickedHere < items.length;
                        }}
                        onChange={(e) => tick(items, e.target.checked)}
                      />
                    </th>
                  )}
                  <th scope="col">Record</th>
                  <th scope="col" className="text-right">
                    <span className="md:hidden">Values</span>
                    <span className="hidden md:inline">Values waiting</span>
                  </th>
                  {!kind && <th scope="col" className={WIDE}>Waiting for</th>}
                  <th scope="col" className={WIDE}>Check against</th>
                  {checker && (
                    <th scope="col">
                      <span className="sr-only">Verify</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {items.map((it, i) => {
                  const loading = !kind && !!records[i]?.isPending;
                  return (
                      <tr key={it.id} data-selected={ticked.has(it.id)}>
                        {checker && (
                          <td>
                            <input type="checkbox" aria-label={`Select ${it.label ?? it.id}`} checked={ticked.has(it.id)} onChange={(e) => tick([it], e.target.checked)} />
                          </td>
                        )}
                        <td>
                          <Link href={`/admin/record?id=${encodeURIComponent(it.id)}`} className="font-bold break-words underline-offset-4 hover:underline">
                            {it.label ?? (loading ? "Loading…" : <LinkedName record={records[i]?.data} fallback={it.id} />)}
                          </Link>
                          {!kind && <span className="block text-row-meta text-muted-foreground">{name(it.kind)}</span>}
                        </td>
                        <td className="text-right">
                          <span className="inline-flex min-w-7 justify-center rounded-xs bg-verify px-1.5 font-bold tabular-nums">{num(it.unverified)}</span>
                        </td>
                        {!kind && (
                          <td className={cn(WIDE, "whitespace-nowrap text-muted-foreground")} title={it.waitingSince && `Since ${isoToDmy(it.waitingSince.slice(0, 10))}`}>
                            {it.waitingSince && waitedFor(it.waitingSince, Date.now())}
                          </td>
                        )}
                        <td className={WIDE}>
                          <span className="flex flex-wrap gap-x-4 gap-y-1">
                            {it.sources?.map((s, n) => <SourceLink key={s} id={s} text={it.sources!.length > 1 ? `Source ${n + 1}` : "Open source"} />)}
                            {it.sources?.length === 0 && <span className="text-muted-foreground">No source linked</span>}
                          </span>
                        </td>
                        {checker && (
                          <td className="text-right">
                            <Button size="sm" variant="outline" type="button" aria-label={`Verify ${it.label ?? it.id}`} disabled={busy} onClick={() => setOne(it)}>
                              Verify
                            </Button>
                          </td>
                        )}
                      </tr>
                  );
                })}
              </tbody>
        </DataTable>
      )}

      {checker && ticked.size > 0 && (
        <SelectionBar count={ticked.size} max={VERIFY_MAX} busy={busy} onClear={() => setTicked(new Map())}>
          <Button size="sm" type="button" disabled={busy || ticked.size > VERIFY_MAX} onClick={() => void send("items", true)}>
            {busy ? "Checking…" : "Verify selected"}
          </Button>
        </SelectionBar>
      )}

      {one && (
        <VerifyOne
          item={one}
          kindName={name(one.kind)}
          next={after(items, one)}
          onNext={setOne}
          onClose={() => setOne(null)}
          onVerified={() => tick([one], false)}
        />
      )}
      {preview && target && (
        <ConfirmVerify preview={preview} names={names} everything={target === "all"} busy={busy} onConfirm={() => void send(target, false)} onCancel={() => setPreview(null)} />
      )}
    </section>
  );
}

/** Kinds shown before "More": the ones with the most waiting. */
const TABS_SHOWN = 4;

/** The first tabs, and the chosen one wherever it stands; a single leftover is shown rather than hidden behind "More". */
export function mainTabs<T extends { code: string }>(tabs: T[], kind: string): T[] {
  const main = tabs.filter((t, i) => i < TABS_SHOWN || t.code === kind);
  return tabs.length - main.length > 1 ? main : tabs;
}

/** One tab per kind with something waiting, most values first, each with its count (GET /overview); the rest under "More". */
function KindTabs({ kind }: { kind: string }) {
  const [all, setAll] = useState(false);
  const kinds = useKinds();
  const overview = useOverview();
  const counted = overview.data?.sections.flatMap((s) => s.kinds.map((k) => ({ code: k.kind, label: k.label, waiting: k.unverified_values as number | null })));
  // Without the counts every kind is offered, so the choice is never lost.
  const offered = counted ?? (overview.error ? (kinds.data ?? []).map((k) => ({ code: k.kind, label: k.label, waiting: null })) : []);
  const tabs = offered.filter((k) => k.waiting !== 0 || k.code === kind).sort((a, b) => (b.waiting ?? 0) - (a.waiting ?? 0));
  const main = mainTabs(tabs, kind);
  const tab = (code: string, label: string, count: number | null | undefined) => ({ key: code || "all", label, count, current: code === kind, href: code ? `/admin/queue?kind=${encodeURIComponent(code)}` : "/admin/queue" });
  return (
    <FilterTabs label="Kind of record" wrap={all} tabs={[{ ...tab("", "All", overview.data?.totals.unverified_values), counting: overview.isPending }, ...(all ? tabs : main).map((k) => tab(k.code, splitLabel(k.label).name, k.waiting))]}>
      {main.length < tabs.length && (
        <Button type="button" variant="outline" size="sm" className="ml-2" aria-expanded={all} onClick={() => setAll(!all)}>
          <LayoutGridIcon className="size-4" />
          {all ? "Show less" : `${tabs.length - main.length} more`}
          <ChevronDownIcon className={cn("size-4 transition-transform motion-reduce:transition-none", all && "rotate-180")} />
        </Button>
      )}
    </FilterTabs>
  );
}

export function SourceLink({ id, text }: { id: string; text: string }) {
  return (
    <a href={`/source/${encodeURIComponent(id)}`} target="_blank" rel="noreferrer" title={`Source ${id}, opens in a new tab`} className="inline-flex items-center gap-1 whitespace-nowrap underline underline-offset-4">
      {text}
      <ExternalLinkIcon aria-hidden className="size-3.5" />
    </a>
  );
}

/** A linked record by its name, or its ID when it has none. */
function RefName({ id }: { id: string }) {
  return <>{useRecordTitle(id) ?? "…"}</>;
}

/** A record with no name of its own (an office term) by the first two records it links: "Hibi Eden · MP, Ernakulam". */
function LinkedName({ record, fallback }: { record: RecordDetail | undefined; fallback: string }) {
  const refs = record?.fields.filter((f) => f.type === "ref" && typeof f.shown?.value === "string").slice(0, 2) ?? [];
  if (!refs.length) return <>{fallback}</>;
  return refs.map((f, i) => (
    <Fragment key={f.key}>
      {i > 0 && " · "}
      <RefName id={f.shown!.value as string} />
    </Fragment>
  ));
}

type RecordField = RecordDetail["fields"][number];

/** The value a waiting one replaced, when it differs: the latest entry before it in the field's history. */
export function replacedValue(field: RecordField): { value: unknown } | null {
  const now = field.history.find((h) => h.claim_id === field.shown?.claim_id);
  if (!now) return null;
  const before = field.history.filter((h) => h.chain_seq < now.chain_seq).sort((a, b) => b.chain_seq - a.chain_seq)[0];
  return before && before.value !== null && JSON.stringify(before.value) !== JSON.stringify(now.value) ? { value: before.value } : null;
}

export function FieldValue({ field, value }: { field: RecordField; value: unknown }) {
  return field.type === "ref" && typeof value === "string" && !field.literals?.includes(value) ? <RefName id={value} /> : <>{shownText(field, value)}</>;
}

/**
 * One record's Verify: its waiting values, what each replaced and its source, then Confirm. This is the preview, so
 * exactly the claims listed are sent (`fields` and `expected`): a value changed meanwhile is refused, not verified.
 * With a `next` record, the checker goes through the list without closing the pop-up; each record is still confirmed on
 * its own.
 */
export function VerifyOne({
  item,
  kindName,
  onRecord,
  next,
  onNext,
  onClose,
  onVerified,
}: {
  item: ToVerify;
  kindName: string;
  /** Opened on the record itself: no link to it. */
  onRecord?: boolean;
  next?: ToVerify;
  onNext?: (next: ToVerify) => void;
  onClose: () => void;
  onVerified?: () => void;
}) {
  const queryClient = useQueryClient();
  const record = useQuery(recordQuery(item.id));
  const waiting = record.data?.fields.filter((f) => f.shown && !f.shown.verified) ?? [];
  /** Values left out of this step: every value starts ticked. */
  const [left, setLeft] = useState<Set<string>>(new Set());
  // Another record: every value is ticked again.
  const [shownId, setShownId] = useState(item.id);
  if (shownId !== item.id) {
    setShownId(item.id);
    setLeft(new Set());
  }
  // A double click must never verify the next record unseen: its buttons wait a moment, and focus goes to its values.
  const [readyId, setReadyId] = useState("");
  const values = useRef<HTMLDivElement>(null);
  const firstId = useRef(item.id);
  useEffect(() => {
    if (firstId.current !== item.id) {
      firstId.current = "";
      values.current?.focus();
    }
    const timer = setTimeout(() => setReadyId(item.id), 500);
    return () => clearTimeout(timer);
  }, [item.id]);
  const chosen = waiting.filter((f) => !left.has(f.key));
  const title = item.label ?? <LinkedName record={record.data} fallback={item.id} />;
  const verify = useMutation<VerifyAnswer, Error, "next" | "close">({
    mutationFn: () => {
      const expected = Object.fromEntries(chosen.map((f) => [f.key, f.shown!.claim_id]));
      return staff<VerifyAnswer>("verify", { method: "POST", body: { items: [{ id: item.id, fields: Object.keys(expected), expected }] } });
    },
    onSuccess: (answer, to) => {
      if (answer.verified_records > 0) {
        toast.success(`Verified ${answer.verified_values} ${answer.verified_values === 1 ? "value" : "values"}${item.label ? `: ${item.label}` : ""}`);
        onVerified?.();
        if (to === "next" && next) onNext?.(next);
        else onClose();
      }
      void queryClient.invalidateQueries({ queryKey: ["staff"] });
    },
    onSettled: () => {
      sending.current = false;
    },
  });
  // Both clicks of a double click come before the button is drawn as disabled.
  const sending = useRef(false);
  const send = (to: "next" | "close") => {
    if (sending.current) return;
    sending.current = true;
    verify.mutate(to);
  };
  const cannot = verify.isPending || record.isFetching || chosen.length === 0 || readyId !== item.id;
  const count = chosen.length === 0 ? "" : chosen.length === 1 ? " 1 value" : ` ${chosen.length} values`;
  const refused = verify.data?.verified_records === 0 ? (verify.data.skipped[0]?.message ?? "Nothing was verified.") : null;
  return (
    <Popup title={title} description={`${kindName}. Compare each value with its source${waiting.length > 1 ? " and untick any you are not sure of" : ""}.`} busy={verify.isPending} onClose={onClose}>
      <div ref={values} tabIndex={-1} className="flex flex-col gap-4 outline-none">
      {record.isPending && <LinesSkeleton lines={5} />}
      <ErrorNote error={record.error} onRetry={record.refetch} />
      {record.data && waiting.length === 0 && <p className="text-note">Nothing is waiting on this record any more.</p>}
      {waiting.length > 0 && (
        <dl className="flex flex-col divide-y divide-line rounded-sm border border-line px-4 text-note">
          {waiting.map((f) => {
            const before = replacedValue(f);
            return (
              <div key={f.key} className="grid grid-cols-[1fr_auto] items-start gap-x-4 gap-y-0.5 py-3">
                <dt className="text-row-meta text-muted-foreground">
                  {waiting.length > 1 ? (
                    <label className="flex w-fit cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        className="size-4 shrink-0 cursor-pointer accent-foreground"
                        disabled={verify.isPending}
                        checked={!left.has(f.key)}
                        onChange={(e) => {
                          const next = new Set(left);
                          if (e.target.checked) next.delete(f.key);
                          else next.add(f.key);
                          setLeft(next);
                        }}
                      />
                      {f.label}
                    </label>
                  ) : (
                    f.label
                  )}
                </dt>
                <dd className="row-span-2 self-center">
                  {f.shown!.source ? <SourceLink id={f.shown!.source} text="Open source" /> : <span className="text-muted-foreground">No source linked</span>}
                </dd>
                <dd className={cn("min-w-0 break-words", waiting.length > 1 && "pl-7", left.has(f.key) && "opacity-50")} lang={f.language}>
                  {before && (
                    <span className="block text-muted-foreground">
                      <span className="sr-only">Before: </span>
                      <s>
                        <FieldValue field={f} value={before.value} />
                      </s>
                    </span>
                  )}
                  <span className="font-bold">
                    {before && <span className="sr-only">Now: </span>}
                    <FieldValue field={f} value={f.shown!.value} />
                  </span>
                </dd>
              </div>
            );
          })}
        </dl>
      )}
      </div>
      {refused && (
        <p role="alert" className="text-note text-destructive">
          Not verified: {refused} The values above are the latest; check them again.
        </p>
      )}
      <ErrorNote error={verify.error} />
      <div className="flex flex-wrap items-center justify-end gap-3">
        {!onRecord && (
          <Link href={`/admin/record?id=${encodeURIComponent(item.id)}`} className="mr-auto text-note underline underline-offset-4">
            Open full record
          </Link>
        )}
        {next && onNext ? (
          <>
            <Button type="button" variant="ghost" disabled={verify.isPending} onClick={() => (verify.reset(), onNext(next))}>
              Skip
            </Button>
            <Button type="button" variant="outline" disabled={cannot} onClick={() => send("close")}>
              Verify and close
            </Button>
            <Button type="button" disabled={cannot} onClick={() => send("next")}>
              {verify.isPending ? "Verifying…" : `Verify${count}, then next`}
            </Button>
          </>
        ) : (
          <>
            <Button type="button" variant="outline" disabled={verify.isPending} onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" disabled={cannot} onClick={() => send("close")}>
              {verify.isPending ? "Verifying…" : `Verify${count}`}
            </Button>
          </>
        )}
      </div>
    </Popup>
  );
}

/** The last step before values are verified: what will happen, then Confirm (N17). */
export function ConfirmVerify({ preview, names, everything, busy, onConfirm, onCancel }: { preview: VerifyAnswer; names: Map<string, string>; everything: boolean; busy: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Popup
      title={preview.verified_records === 0 ? "Nothing can be verified" : `Verify ${num(preview.verified_records)} ${preview.verified_records === 1 ? "record" : "records"}?`}
      description={`${everything ? "This includes records you have not opened. " : ""}Confirm only if you have compared the values with their sources. Nothing is saved yet.`}
      busy={busy}
      onClose={onCancel}
    >
      <VerifyReport answer={preview} names={names} />
      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="button" disabled={busy || preview.verified_records === 0} onClick={onConfirm}>
          {busy ? "Verifying…" : "Yes, verify"}
        </Button>
      </div>
    </Popup>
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
    <section aria-label="Preview" className="flex flex-col gap-2 rounded-sm border border-input bg-background p-3 text-note">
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
export function VerifyReport({ answer, names }: { answer: VerifyAnswer; names?: Map<string, string> }) {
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
                  {names?.get(s.id) ?? s.id}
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
