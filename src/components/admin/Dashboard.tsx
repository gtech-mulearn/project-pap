"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { canEdit, canUpload, canVerify, staff } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { categorise, kindLabel } from "./catalogue";
import { ErrorNote, Labelled, Loading, inputClass, useKinds } from "./parts";

type Queue = { more: boolean; records: { id: string; kind: string }[] };

type KindCount = { kind: string; label: string; records: number; withdrawn: number; verified_values: number; unverified_values: number };
/** GET /overview (§29): the dashboard's figures, counted when asked. */
type Overview = {
  as_of: string;
  totals: { records: number; withdrawn: number; verified_values: number; unverified_values: number; verified_share: number | null };
  sections: { group: string; kinds: KindCount[] }[];
  people: { total: number; published: number; not_published: number; malayalam_name_missing: number; with_portrait: number };
  waiting_for_checker: { kind: string; label: string; unverified_values: number }[];
  activity: { days: number; series: { date: string; values_changed: number; values_verified: number }[] };
  coverage: { states: { code: string; label: string }[]; datasets: { dataset: string; label: string; places: number; counts: Record<string, number> }[] };
  queues: { merge_cases_open: number; reports_open: number; rti_requests_open: number };
};

/** Days of activity the dashboard shows. */
const ACTIVITY_DAYS = 14;
const num = (n: number) => n.toLocaleString("en-IN");

/** How many queued records the dashboard reads (GET /unverified caps its answer; `more` says there are others). */
const QUEUE_LIMIT = 200;

/**
 * The console's home: what the person's roles allow, records waiting for a checker (GET /unverified), a quick find,
 * the statistics (GET /overview) and every kind by group with its counts.
 */
export function Dashboard() {
  const me = useMe();
  const kinds = useKinds();
  const queue = useQuery({ queryKey: ["staff", "unverified", "dashboard"], queryFn: () => staff<Queue>(`unverified?limit=${QUEUE_LIMIT}`) });
  const overview = useQuery({ queryKey: ["staff", "overview", ACTIVITY_DAYS], queryFn: () => staff<Overview>(`overview?days=${ACTIVITY_DAYS}`) });
  const counts = new Map(overview.data?.sections.flatMap((s) => s.kinds.map((k) => [k.kind, k] as const)));

  const can = [
    { ok: true, text: "Find and open any record, with each value's source, history and verification" },
    { ok: canEdit(me), text: "Add records, correct values, clear optional values, withdraw and restore records", role: "editor" },
    { ok: canVerify(me), text: "Verify values against their sources", role: "checker", href: "/admin/queue" },
    { ok: canUpload(me), text: "Check and upload filled data sheets", role: "extractor", href: "/admin/upload" },
  ];

  const waiting = new Map<string, number>();
  for (const r of queue.data?.records ?? []) waiting.set(r.kind, (waiting.get(r.kind) ?? 0) + 1);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-section-title font-bold">Dashboard</h1>
        <p className="text-note text-muted-foreground">Signed in as {me.display_name}. Saved values go live at once with a ? until a checker verifies them.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="flex flex-col gap-2 rounded-md border-2 border-border bg-card p-4">
          <h2 className="text-row-title font-bold">What you can do</h2>
          <ul className="flex flex-col gap-1.5 text-note">
            {can.map((c) => (
              <li key={c.text} className={c.ok ? "" : "text-muted-foreground"}>
                <span aria-hidden="true">{c.ok ? "✓ " : "– "}</span>
                {c.ok && c.href ? (
                  <Link href={c.href} className="underline underline-offset-4">
                    {c.text}
                  </Link>
                ) : (
                  c.text
                )}
                {!c.ok && c.role && <span className="text-row-meta"> (needs the {c.role} role)</span>}
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-2 rounded-md border-2 border-border bg-card p-4">
          <h2 className="text-row-title font-bold">Waiting for a checker</h2>
          {queue.isPending && <Loading />}
          <ErrorNote error={queue.error} />
          {queue.data && queue.data.records.length === 0 && <p className="text-note">Nothing is waiting: every value is verified.</p>}
          {queue.data && queue.data.records.length > 0 && (
            <>
              <p className="text-note">
                <strong>
                  {queue.data.records.length}
                  {queue.data.more && "+"}
                </strong>{" "}
                records have values showing a ?.
              </p>
              <ul className="flex flex-wrap gap-2">
                {[...waiting]
                  .sort((a, b) => b[1] - a[1])
                  .map(([code, n]) => (
                    <li key={code}>
                      <Link
                        href={canVerify(me) ? `/admin/queue?kind=${encodeURIComponent(code)}` : `/admin?kind=${encodeURIComponent(code)}`}
                        className="inline-flex rounded-full border-2 border-border px-2.5 py-0.5 text-row-meta hover:bg-accent"
                      >
                        {kindLabel(kinds.data, code)} · {n}
                      </Link>
                    </li>
                  ))}
              </ul>
              {queue.data.more && <p className="text-row-meta text-muted-foreground">Counted from the {QUEUE_LIMIT} longest waiting; there are more.</p>}
            </>
          )}
        </section>
      </div>

      <Statistics overview={overview} queueHref={canVerify(me) ? "/admin/queue" : undefined} />

      <QuickFind />

      <section className="flex flex-col gap-3">
        <h2 className="text-panel-title font-bold">Records by group</h2>
        <p className="text-note text-muted-foreground">Open a kind to see and search its records. Counts are live records, and verified out of all values shown.</p>
        {kinds.isPending && <Loading />}
        <ErrorNote error={kinds.error} />
        {kinds.data && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {categorise(kinds.data).map((c) => (
              <section key={c.id} className="flex flex-col gap-2 rounded-md border-2 border-border bg-card p-4">
                <h3 className="text-row-title font-bold">{c.title}</h3>
                <p className="text-row-meta text-muted-foreground">{c.blurb}</p>
                <ul className="flex flex-col gap-0.5 text-note">
                  {c.kinds.map((k) => {
                    const n = counts.get(k.kind);
                    return (
                      <li key={k.kind} className="flex flex-wrap justify-between gap-x-2">
                        <Link href={`/admin?kind=${encodeURIComponent(k.kind)}`} className="underline-offset-4 hover:underline">
                          {k.label}
                        </Link>
                        {n && (
                          <span className="text-row-meta text-muted-foreground">
                            {num(n.records)} · {num(n.verified_values)} of {num(n.verified_values + n.unverified_values)} verified
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Tile({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="flex flex-col rounded-md border-2 border-border bg-card p-3">
      <dt className="text-row-meta text-muted-foreground">{label}</dt>
      <dd className="text-section-title font-bold">{value}</dd>
      {note && <dd className="text-row-meta text-muted-foreground">{note}</dd>}
    </div>
  );
}

const cell = "border-b border-border p-2";

/** The figures of GET /overview: headline tiles, people, open queues, the kinds waiting most, activity and coverage. */
function Statistics({ overview, queueHref }: { overview: UseQueryResult<Overview>; queueHref?: string }) {
  const o = overview.data;
  return (
    <section className="flex flex-col gap-4" aria-labelledby="stats-title">
      <h2 id="stats-title" className="text-panel-title font-bold">
        Statistics
      </h2>
      {overview.isPending && <Loading />}
      <ErrorNote error={overview.error} />
      {o && (
        <>
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <Tile label="Live records" value={num(o.totals.records)} />
            <Tile label="Withdrawn records" value={num(o.totals.withdrawn)} />
            <Tile label="Verified values" value={num(o.totals.verified_values)} />
            <Tile label="Values showing ?" value={num(o.totals.unverified_values)} />
            <Tile label="Share verified" value={o.totals.verified_share === null ? "–" : `${Math.round(o.totals.verified_share * 10) / 10}%`} />
          </dl>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="flex flex-col gap-2">
              <h3 className="text-row-title font-bold">People</h3>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Tile label="People" value={num(o.people.total)} />
                <Tile label="Published" value={num(o.people.published)} />
                <Tile label="Not published" value={num(o.people.not_published)} />
                <Tile label="Missing a Malayalam name" value={num(o.people.malayalam_name_missing)} />
                <Tile label="With a portrait" value={num(o.people.with_portrait)} />
              </dl>
            </section>
            <section className="flex flex-col gap-2">
              <h3 className="text-row-title font-bold">Open cases</h3>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Tile label="Merge cases" value={num(o.queues.merge_cases_open)} />
                <Tile label="Readers' reports" value={num(o.queues.reports_open)} />
                <Tile label="RTI requests" value={num(o.queues.rti_requests_open)} />
              </dl>
            </section>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="flex flex-col gap-2 rounded-md border-2 border-border bg-card p-4">
              <h3 className="text-row-title font-bold">Kinds waiting most for a checker</h3>
              {o.waiting_for_checker.length === 0 ? (
                <p className="text-note">No values are waiting.</p>
              ) : (
                <table className="w-full border-collapse text-left text-note">
                  <thead>
                    <tr className="text-row-meta text-muted-foreground">
                      <th className={cell}>Kind</th>
                      <th className={cn(cell, "text-right")}>Values showing ?</th>
                    </tr>
                  </thead>
                  <tbody>
                    {o.waiting_for_checker.map((k) => (
                      <tr key={k.kind}>
                        <td className={cell}>
                          {queueHref ? (
                            <Link href={`${queueHref}?kind=${encodeURIComponent(k.kind)}`} className="underline-offset-4 hover:underline">
                              {k.label}
                            </Link>
                          ) : (
                            k.label
                          )}
                        </td>
                        <td className={cn(cell, "text-right")}>{num(k.unverified_values)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
            <section className="flex flex-col gap-2 rounded-md border-2 border-border bg-card p-4">
              <h3 className="text-row-title font-bold">Daily activity (last {o.activity.days} days)</h3>
              <table className="w-full border-collapse text-left text-note">
                <thead>
                  <tr className="text-row-meta text-muted-foreground">
                    <th className={cell}>Day</th>
                    <th className={cn(cell, "text-right")}>Values changed</th>
                    <th className={cn(cell, "text-right")}>Values verified</th>
                  </tr>
                </thead>
                <tbody>
                  {[...o.activity.series].reverse().map((d) => (
                    <tr key={d.date}>
                      <td className={cell}>{new Date(d.date).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "UTC" })}</td>
                      <td className={cn(cell, "text-right")}>{num(d.values_changed)}</td>
                      <td className={cn(cell, "text-right")}>{num(d.values_verified)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
          <section className="flex flex-col gap-2 rounded-md border-2 border-border bg-card p-4">
            <h3 className="text-row-title font-bold">Coverage by dataset</h3>
            {o.coverage.datasets.length === 0 ? (
              <p className="text-note">No coverage is recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-note">
                  <thead>
                    <tr className="text-row-meta text-muted-foreground">
                      <th className={cell}>Dataset</th>
                      <th className={cn(cell, "text-right")}>Places</th>
                      {o.coverage.states.map((st) => (
                        <th key={st.code} className={cn(cell, "text-right")}>
                          {st.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {o.coverage.datasets.map((d) => (
                      <tr key={d.dataset}>
                        <td className={cell}>{d.label}</td>
                        <td className={cn(cell, "text-right")}>{num(d.places)}</td>
                        {o.coverage.states.map((st) => (
                          <td key={st.code} className={cn(cell, "text-right")}>
                            {num(d.counts[st.code] ?? 0)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}

/** Kind + text → that kind's page with the search run (GET /kinds/{kind}/records?q=). */
function QuickFind() {
  const router = useRouter();
  const kinds = useKinds();
  const [kind, setKind] = useState("");
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string>();
  return (
    <section className="flex flex-col gap-3 rounded-md border-2 border-border bg-card p-4">
      <h2 className="text-row-title font-bold">Find a record</h2>
      <form
        noValidate
        className="grid gap-3 md:grid-cols-[16rem_1fr_auto] md:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          if (!kind) return setProblem("Choose what kind of record to look for.");
          if (text.trim().length < 2) return setProblem("Type at least 2 letters of a name or title.");
          router.push(`/admin?${new URLSearchParams({ kind, q: text.trim() })}`);
        }}
      >
        <Labelled id="find-kind" label="Kind of record">
          <select id="find-kind" className={inputClass} value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">Choose…</option>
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
        <Labelled id="find-q" label="Name or title">
          <input id="find-q" className={inputClass} placeholder="Ernakulam" value={text} onChange={(e) => setText(e.target.value)} />
        </Labelled>
        <Button type="submit">Find</Button>
      </form>
      {problem && (
        <p role="alert" className="text-note text-destructive">
          {problem}
        </p>
      )}
    </section>
  );
}
