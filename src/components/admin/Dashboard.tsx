"use client";

import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { STATE_NAMES, canEdit, canImport, canVerify, staff, type Me } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { categorise, kindLabel } from "./catalogue";
import { CHART_COLOURS, Legend, LineChart, StackedBars, TableView, Tile, coverageColour, type BarRow } from "./DashboardCharts";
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

/** The activity ranges offered (N48); the API takes 7 to 365 days. */
const RANGES = [30, 90];
const num = (n: number) => n.toLocaleString("en-IN");

/** The states a person can pick: those of their roles, and Kerala (the only state loaded so far). */
export const stateChoices = (me: Me) => [...new Set([...me.roles.map((r) => r.state).filter((x): x is string => !!x), "kl"])].sort();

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
  const [days, setDays] = useState(RANGES[0]);
  const [state, setState] = useState("");
  const overview = useQuery({
    queryKey: ["staff", "overview", days, state],
    placeholderData: keepPreviousData,
    queryFn: () => staff<Overview>(`overview?${new URLSearchParams({ days: String(days), ...(state && { state }) })}`),
  });
  const counts = new Map(overview.data?.sections.flatMap((s) => s.kinds.map((k) => [k.kind, k] as const)));

  const can = [
    { ok: true, text: "Find and open any record, with each value's source, history and verification" },
    { ok: canEdit(me), text: "Add records, correct values, clear optional values, withdraw and restore records", role: "editor" },
    { ok: canImport(me), text: "Import records from a CSV file, with Import CSV on each kind's page", role: "editor or extractor" },
    { ok: canVerify(me), text: "Verify values against their sources", role: "checker", href: "/admin/queue" },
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

      {/* One row of filters above everything it scopes (N48): the statistics, the charts and the counts by group. */}
      <div className="flex flex-wrap items-end gap-4 rounded-md border-2 border-border bg-card p-3">
        <div className="w-48">
          <Labelled id="dash-state" label="State">
            <select id="dash-state" className={inputClass} value={state} onChange={(e) => setState(e.target.value)}>
              <option value="">All states</option>
              {stateChoices(me).map((c) => (
                <option key={c} value={c}>
                  {STATE_NAMES[c] ?? c.toUpperCase()}
                </option>
              ))}
            </select>
          </Labelled>
        </div>
        <fieldset className="flex items-center gap-3 pb-2 text-note">
          <legend className="sr-only">Activity over</legend>
          <span className="text-muted-foreground">Activity over</span>
          {RANGES.map((d) => (
            <label key={d} className="flex items-center gap-1.5">
              <input type="radio" name="dash-days" checked={days === d} onChange={() => setDays(d)} />
              {d} days
            </label>
          ))}
        </fieldset>
        {overview.isFetching && <span className="pb-2 text-row-meta text-muted-foreground">Loading…</span>}
      </div>

      <Statistics overview={overview} state={state} queueHref={canVerify(me) ? "/admin/queue" : undefined} />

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

const cell = "border-b border-border p-2";

/** A kind's table, filtered (the table keeps its filters in the address, Step 2). */
const tableHref = (kind: string, filters: Record<string, string>) => `/admin?${new URLSearchParams({ kind, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) })}`;

/** A kind's verified and waiting values as one bar: each part opens the kind's table, the ? part filtered to "waiting". */
export function verificationRow(k: KindCount, state: string): BarRow {
  const total = k.verified_values + k.unverified_values;
  return {
    key: k.kind,
    label: k.label,
    href: tableHref(k.kind, { state }),
    segments: [
      { name: "Verified", value: k.verified_values, colour: CHART_COLOURS.verified, href: tableHref(k.kind, { state, unverified: "false" }) },
      { name: "Not verified yet", value: k.unverified_values, colour: CHART_COLOURS.waiting, href: tableHref(k.kind, { state, unverified: "true" }) },
    ],
    note: total ? `${num(k.verified_values)} of ${num(total)} verified` : "No values yet",
  };
}

/** The figures of GET /overview (N48): headline tiles, charts of verification, activity, coverage and people, each linked to its list. */
function Statistics({ overview, state, queueHref }: { overview: UseQueryResult<Overview>; state: string; queueHref?: string }) {
  const o = overview.data;
  // How complete people's records are: the People list's own counts (GET /people?complete=, A1).
  const complete = useQuery({
    queryKey: ["staff", "people", "complete-counts"],
    queryFn: async () => {
      const count = (c: string) => staff<{ total: number }>(`people?complete=${c}&page_size=1`).then((r) => r.total);
      const [yes, no] = await Promise.all([count("true"), count("false")]);
      return { yes, no };
    },
  });
  const states = o?.coverage.states ?? [];
  // Eight colours at most: any further coverage state is folded into "Other".
  const shown = states.slice(0, states.length > 8 ? 7 : 8);
  return (
    <section className={cn("flex flex-col gap-4", overview.isFetching && overview.isPlaceholderData && "opacity-60")} aria-labelledby="stats-title">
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
            <Tile label="Values showing ?" value={num(o.totals.unverified_values)} href={queueHref} />
            <Tile label="Share verified" value={o.totals.verified_share === null ? "–" : `${Math.round(o.totals.verified_share * 10) / 10}%`} />
          </dl>

          <section className="flex flex-col gap-3 rounded-md border-2 border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-row-title font-bold">Verified and not verified yet, by section</h3>
              <Legend
                items={[
                  { colour: CHART_COLOURS.verified, name: "Verified" },
                  { colour: CHART_COLOURS.waiting, name: "Not verified yet (?)" },
                ]}
              />
            </div>
            <p className="text-row-meta text-muted-foreground">Values shown now. Open a kind, or its ? part for the records still waiting.</p>
            <div className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
              {o.sections.map((g) => (
                <div key={g.group} className="flex flex-col gap-2">
                  <h4 className="text-note font-bold">{g.group}</h4>
                  <StackedBars title={`${g.group}: verified and not verified values`} rows={g.kinds.map((k) => verificationRow(k, state))} />
                </div>
              ))}
            </div>
            <TableView
              head={["Kind", "Records", "Withdrawn", "Verified values", "Values showing ?"]}
              rows={o.sections.flatMap((g) => g.kinds.map((k) => [`${g.group} · ${k.label}`, num(k.records), num(k.withdrawn), num(k.verified_values), num(k.unverified_values)]))}
            />
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="flex flex-col gap-2 rounded-md border-2 border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-row-title font-bold">Activity, last {o.activity.days} days</h3>
                <Legend
                  line
                  items={[
                    { colour: CHART_COLOURS.changed, name: "Values changed" },
                    { colour: CHART_COLOURS.verified, name: "Values verified" },
                  ]}
                />
              </div>
              <LineChart
                title={`Activity, last ${o.activity.days} days`}
                days={o.activity.series.map((d) => d.date)}
                series={[
                  { name: "Changed", colour: CHART_COLOURS.changed, values: o.activity.series.map((d) => d.values_changed) },
                  { name: "Verified", colour: CHART_COLOURS.verified, values: o.activity.series.map((d) => d.values_verified) },
                ]}
              />
              <TableView
                head={["Day", "Values changed", "Values verified"]}
                rows={[...o.activity.series].reverse().map((d) => [new Date(d.date).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "UTC" }), num(d.values_changed), num(d.values_verified)])}
              />
            </section>

            <section className="flex flex-col gap-2 rounded-md border-2 border-border bg-card p-4">
              <h3 className="text-row-title font-bold">People</h3>
              {complete.data && (
                <>
                  <Legend
                    items={[
                      { colour: CHART_COLOURS.verified, name: "Complete" },
                      { colour: CHART_COLOURS.rest, name: "Not complete" },
                    ]}
                  />
                  <StackedBars
                    title="People: complete and not complete records"
                    rows={[
                      {
                        key: "people",
                        label: "Every person",
                        href: "/admin/people",
                        segments: [
                          { name: "Complete", value: complete.data.yes, colour: CHART_COLOURS.verified, href: "/admin/people" },
                          { name: "Not complete", value: complete.data.no, colour: CHART_COLOURS.rest, href: "/admin/people" },
                        ],
                        note: `${num(complete.data.yes)} of ${num(complete.data.yes + complete.data.no)} complete`,
                      },
                    ]}
                  />
                  <p className="text-row-meta text-muted-foreground">Counted for every state: the People list has no state filter.</p>
                </>
              )}
              <ErrorNote error={complete.error} />
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Tile label="People" value={num(o.people.total)} href="/admin/people" />
                <Tile label="Published" value={num(o.people.published)} />
                <Tile label="Not published" value={num(o.people.not_published)} />
                <Tile label="Missing a Malayalam name" value={num(o.people.malayalam_name_missing)} />
                <Tile label="With a portrait" value={num(o.people.with_portrait)} />
              </dl>
            </section>
          </div>

          <section className="flex flex-col gap-2 rounded-md border-2 border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-row-title font-bold">
                <Link href="/admin/coverage" className="underline-offset-4 hover:underline">
                  Coverage by dataset
                </Link>
              </h3>
              {states.length > 0 && <Legend items={[...shown.map((st, i) => ({ colour: coverageColour(i), name: st.label })), ...(states.length > shown.length ? [{ colour: "#8a8a8a", name: "Other" }] : [])]} />}
            </div>
            {o.coverage.datasets.length === 0 ? (
              <p className="text-note">No coverage is recorded yet.</p>
            ) : (
              <>
                <StackedBars
                  title="Coverage by dataset: places in each state"
                  rows={o.coverage.datasets.map((d) => ({
                    key: d.dataset,
                    label: d.label,
                    href: "/admin/coverage",
                    segments: [
                      ...shown.map((st, i) => ({ name: st.label, value: d.counts[st.code] ?? 0, colour: coverageColour(i) })),
                      ...(states.length > shown.length
                        ? [{ name: "Other", value: states.slice(shown.length).reduce((n, st) => n + (d.counts[st.code] ?? 0), 0), colour: "#8a8a8a" }]
                        : []),
                    ],
                    note: `${num(d.places)} places`,
                  }))}
                />
                <TableView
                  head={["Dataset", "Places", ...states.map((st) => st.label)]}
                  rows={o.coverage.datasets.map((d) => [d.label, num(d.places), ...states.map((st) => num(d.counts[st.code] ?? 0))])}
                />
              </>
            )}
          </section>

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
                          <Link href={queueHref ? `${queueHref}?kind=${encodeURIComponent(k.kind)}` : tableHref(k.kind, { state, unverified: "true" })} className="underline-offset-4 hover:underline">
                            {k.label}
                          </Link>
                        </td>
                        <td className={cn(cell, "text-right")}>{num(k.unverified_values)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
            <section className="flex flex-col gap-2">
              <h3 className="text-row-title font-bold">Open cases</h3>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Tile label="Merge cases" value={num(o.queues.merge_cases_open)} />
                <Tile label="Readers' reports" value={num(o.queues.reports_open)} />
                <Tile label="RTI requests" value={num(o.queues.rti_requests_open)} href="/admin/coverage" />
              </dl>
            </section>
          </div>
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
