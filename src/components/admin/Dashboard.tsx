"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowRightIcon, CheckIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { STATE_NAMES, canVerify, staff, type Me } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { splitLabel } from "./catalogue";
import { CHART_COLOURS, Legend, LineChart, StackedBars, TableView, coverageColour } from "./DashboardCharts";
import { DataTable, WIDE } from "./DataTable";
import { ROW_CHOICES, setRows, useMenuState } from "./menuState";
import { Picker } from "./Picker";
import { ErrorNote, Pager } from "./parts";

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
/** Rows in "Waiting most for a checker"; the table of every kind has the rest. */
const WAITING_SHOWN = 5;
const OTHER_COLOUR = "#8a8a8a";
const num = (n: number) => n.toLocaleString("en-IN");
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** The states a person can pick: those of their roles, and Kerala (the only state loaded so far). */
export const stateChoices = (me: Me) => [...new Set([...me.roles.map((r) => r.state).filter((x): x is string => !!x), "kl"])].sort();

/** A kind's table, filtered (the table keeps its filters in the address, Step 2). */
const tableHref = (kind: string, filters: Record<string, string>) => `/admin?${new URLSearchParams({ kind, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) })}`;

export type GroupProgress = { name: string; verified: number; waiting: number; share: number | null };

/** How far each group is checked, all its kinds together: most values waiting first, groups with no values last. */
export function groupProgress(sections: Overview["sections"]): GroupProgress[] {
  return sections
    .map((g) => {
      const verified = sum(g.kinds.map((k) => k.verified_values));
      const waiting = sum(g.kinds.map((k) => k.unverified_values));
      return { name: g.group, verified, waiting, share: verified + waiting ? (100 * verified) / (verified + waiting) : null };
    })
    .sort((a, b) => Number(a.share === null) - Number(b.share === null) || b.waiting - a.waiting);
}

/** "99.9%", never rounded up to 100% while a value still waits. */
export const shareText = (share: number | null) => (share === null ? "–" : `${share < 100 ? Math.min(99.9, Math.round(share * 10) / 10) : 100}%`);

/** GET /overview; To verify reads its counts per kind too (the same query, so it is not asked twice). */
export function useOverview(days = RANGES[0], state = "") {
  return useQuery({
    queryKey: ["staff", "overview", days, state],
    placeholderData: keepPreviousData,
    queryFn: () => staff<Overview>(`overview?${new URLSearchParams({ days: String(days), ...(state && { state }) })}`),
  });
}

/**
 * The console's home (N48): the headline figures, what needs someone's attention, activity, verification by group and
 * coverage, all from GET /overview. Finding a record is the top bar's search; opening a kind is the side menu.
 */
export function Dashboard() {
  const me = useMe();
  const [days, setDays] = useState(RANGES[0]);
  const [state, setState] = useState("");
  const overview = useOverview(days, state);
  const o = overview.data;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-district-name">Dashboard</h1>
          <p role="status" className="text-note text-muted-foreground">
            {overview.isFetching ? "Counting…" : o ? `Counted at ${new Date(o.as_of).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label htmlFor="dash-state" className="text-note font-bold">
            State
          </label>
          <Picker id="dash-state" pill className="w-44" value={state} onChange={setState} options={[{ value: "", label: "All states" }, ...stateChoices(me).map((c) => ({ value: c, label: STATE_NAMES[c] ?? c.toUpperCase() }))]} />
        </div>
      </div>
      <ErrorNote error={overview.error} />
      {overview.isPending && <Placeholder />}
      {o && (
        <div className={cn("flex flex-col gap-6 transition-opacity", overview.isPlaceholderData && "opacity-60")}>
          <Figures o={o} queueHref={canVerify(me) ? "/admin/queue" : undefined} />
          <div className="grid gap-6 lg:grid-cols-3">
            <Activity o={o} days={days} onDays={setDays} />
            <Attention o={o} />
          </div>
          <div className="grid items-start gap-6 lg:grid-cols-3">
            <Verification o={o} />
            <Waiting o={o} state={state} toQueue={canVerify(me)} />
          </div>
          {/* A new state starts again at page 1. */}
          <KindTable key={state} o={o} state={state} />
          <Coverage o={o} />
        </div>
      )}
    </div>
  );
}

/** The page's shape while the first figures load, so nothing jumps when they arrive. */
function Placeholder() {
  const block = "animate-pulse rounded-md bg-muted motion-reduce:animate-none";
  return (
    <div aria-hidden className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={cn(block, "h-32")} />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className={cn(block, "h-72 lg:col-span-2")} />
        <div className={cn(block, "h-72")} />
      </div>
    </div>
  );
}

function Card({ title, aside, note, className, children }: { title: ReactNode; aside?: ReactNode; note?: string; className?: string; children: ReactNode }) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-4 rounded-md border-2 border-border bg-card p-5", className)}>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 className="text-brand">{title}</h2>
          {aside}
        </div>
        {note && <p className="text-row-meta text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  );
}

/** One headline figure. With `href` the whole tile opens the list it counts. */
function Figure({ label, value, note, href, share, alert }: { label: string; value: string; note: string; href?: string; share?: number | null; alert?: boolean }) {
  // A <dl> may hold only <div> groups of <dt>/<dd>: a linked tile keeps that, and its label's link covers the whole tile.
  return (
    <div className={cn("group relative flex flex-col rounded-md border-2 border-border bg-card p-4 transition-colors", alert && "bg-secondary", href && "hover:bg-accent")}>
      <dt className="flex items-start justify-between gap-2 text-note font-bold">
        {href ? (
          <Link href={href} className="after:absolute after:inset-0 after:rounded-md">
            {label}
          </Link>
        ) : (
          label
        )}
        {href && <ArrowRightIcon aria-hidden className="mt-0.5 size-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />}
      </dt>
      <dd className="mt-2 text-person-name-phone">{value}</dd>
      {share != null && (
        <dd aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
          <span className="block h-full rounded-full" style={{ width: `${share}%`, background: CHART_COLOURS.verified }} />
        </dd>
      )}
      <dd className="mt-auto pt-2 text-row-meta text-muted-foreground">{note}</dd>
    </div>
  );
}

function Figures({ o, queueHref }: { o: Overview; queueHref?: string }) {
  const { records, verified_values: verified, unverified_values: waiting, verified_share: share } = o.totals;
  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <Figure label="Waiting for a checker" value={num(waiting)} note={waiting ? "values showing a ?" : "Every value is verified"} href={queueHref} alert={waiting > 0} />
      <Figure label="Verified" value={shareText(share)} note={`${num(verified)} of ${num(verified + waiting)} values`} share={share} />
      <Figure label="Records" value={num(records)} note="live in the database" />
      <Figure label="People" value={num(o.people.total)} note={`${num(o.people.published)} on the public site`} href="/admin/people" />
    </dl>
  );
}

function Activity({ o, days, onDays }: { o: Overview; days: number; onDays: (days: number) => void }) {
  const { series } = o.activity;
  const title = `Activity, last ${o.activity.days} days`;
  return (
    <Card
      className="lg:col-span-2"
      title="Activity"
      aside={
        <fieldset className="flex rounded-full border-2 border-border p-0.5 text-row-meta font-bold">
          <legend className="sr-only">Show activity over</legend>
          {RANGES.map((d) => (
            <label key={d} className="flex h-7 cursor-pointer items-center rounded-full px-3 has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
              <input type="radio" name="dash-days" className="sr-only" checked={days === d} onChange={() => onDays(d)} />
              {d} days
            </label>
          ))}
        </fieldset>
      }
    >
      <Legend
        line
        items={[
          { colour: CHART_COLOURS.changed, name: `${num(sum(series.map((d) => d.values_changed)))} values changed` },
          { colour: CHART_COLOURS.verified, name: `${num(sum(series.map((d) => d.values_verified)))} values verified` },
        ]}
      />
      <LineChart
        title={title}
        days={series.map((d) => d.date)}
        series={[
          { name: "Changed", colour: CHART_COLOURS.changed, values: series.map((d) => d.values_changed) },
          { name: "Verified", colour: CHART_COLOURS.verified, values: series.map((d) => d.values_verified) },
        ]}
      />
      <TableView
        head={["Day", "Values changed", "Values verified"]}
        rows={[...series].reverse().map((d) => [new Date(d.date).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "UTC" }), num(d.values_changed), num(d.values_verified)])}
      />
    </Card>
  );
}

/** One count per line; with `href` the line opens where the work is done. */
function CountList({ rows }: { rows: { label: string; count: number; href?: string }[] }) {
  return (
    <ul className="-my-1 flex flex-col divide-y-2 divide-line">
      {rows.map((r) => {
        const line = (
          <>
            <span className="min-w-0 flex-1">{r.label}</span>
            <span className={cn("font-bold tabular-nums", !r.count && "font-normal text-muted-foreground")}>{num(r.count)}</span>
            {r.href ? <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" /> : <span aria-hidden className="w-4" />}
          </>
        );
        const row = "flex min-h-11 items-center gap-2 py-1.5 text-note";
        return (
          <li key={r.label}>
            {r.href ? (
              <Link href={r.href} className={cn(row, "underline-offset-4 hover:underline")}>
                {line}
              </Link>
            ) : (
              <div className={row}>{line}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Work that is open or records that are incomplete, whoever has to do it. */
function Attention({ o }: { o: Overview }) {
  // How complete people's records are: the People list's own count (GET /people?complete=, A1). It has no state filter.
  const incomplete = useQuery({
    queryKey: ["staff", "people", "incomplete-count"],
    queryFn: () => staff<{ total: number }>("people?complete=false&page_size=1").then((r) => r.total),
  });
  return (
    <Card title="Needs attention">
      <CountList
        rows={[
          { label: "Readers' reports open", count: o.queues.reports_open, href: "/admin/reports" },
          { label: "RTI requests open", count: o.queues.rti_requests_open, href: "/admin/coverage" },
          { label: "Possible duplicate people", count: o.queues.merge_cases_open },
          ...(incomplete.data === undefined ? [] : [{ label: "People with missing details (all states)", count: incomplete.data, href: "/admin/people?view=incomplete" }]),
          { label: "People without a Malayalam name", count: o.people.malayalam_name_missing, href: "/admin/people?view=noml" },
          { label: "People not on the public site", count: o.people.not_published, href: "/admin/people?view=unpublished" },
        ]}
      />
      <ErrorNote error={incomplete.error} />
    </Card>
  );
}

/** A share as a ring filled clockwise from the top, its number inside. The gap stays open until it is truly 100%. */
function Ring({ share }: { share: number | null }) {
  const r = 42;
  const around = 2 * Math.PI * r;
  const filled = share === null ? 0 : share < 100 ? Math.min(share, 98.5) : 100;
  return (
    <span className="relative block size-22">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
        <circle cx={50} cy={50} r={r} fill="none" strokeWidth={10} className="stroke-muted" />
        {filled > 0 && <circle cx={50} cy={50} r={r} fill="none" strokeWidth={10} stroke={CHART_COLOURS.verified} strokeDasharray={`${(around * filled) / 100} ${around}`} />}
      </svg>
      <span className={cn("absolute inset-0 flex items-center justify-center text-brand", share === null && "text-muted-foreground")}>{shareText(share)}</span>
    </span>
  );
}

function Verification({ o }: { o: Overview }) {
  const groups = groupProgress(o.sections);
  const total = sum(groups.map((g) => g.verified + g.waiting));
  const done = groups.filter((g) => g.share === 100).length;
  const most = groups[0];
  return (
    <Card
      className="lg:col-span-2"
      title="How much is verified"
      note={
        !total
          ? "No values are recorded yet."
          : most.waiting
            ? `${done} of ${groups.length} groups are fully verified. ${most.name} needs the most work: ${num(most.waiting)} left.`
            : "Every value in every group is verified."
      }
    >
      <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-5">
        {groups.map((g) => (
          <li key={g.name} className="flex flex-col items-center text-center" title={g.share === null ? undefined : `${num(g.verified)} of ${num(g.verified + g.waiting)} values verified`}>
            <Ring share={g.share} />
            <span className="mt-2 text-note leading-tight font-bold">{g.name}</span>
            <span className="mt-1 inline-flex items-center gap-1 text-row-meta text-muted-foreground">
              {g.share === null ? (
                "No values yet"
              ) : g.waiting ? (
                `${num(g.waiting)} left`
              ) : (
                <>
                  <CheckIcon aria-hidden className="size-3.5" />
                  All verified
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Every kind, also those the side menu leaves out, with links to its records and to the ones still waiting. */
function KindTable({ o, state }: { o: Overview; state: string }) {
  const [page, setPage] = useState(1);
  const { rows: size } = useMenuState();
  const kinds = o.sections.flatMap((g) => g.kinds.map((k) => ({ ...k, group: g.group })));
  const pages = Math.max(1, Math.ceil(kinds.length / size));
  const at = Math.min(page, pages);
  const first = (at - 1) * size;
  const rows = kinds.slice(first, first + size);
  const count = (n: number) => <span className={cn(!n && "text-muted-foreground")}>{num(n)}</span>;
  return (
    <section aria-labelledby="every-kind" className="flex min-w-0 flex-col gap-3">
      <div>
        <h2 id="every-kind" className="text-brand">
          Every kind of record
        </h2>
        <p className="text-row-meta text-muted-foreground">Open a kind to see its records, or its waiting number for the ones a checker still has to verify.</p>
      </div>
      {/* As tall as a full page of 10, so the buttons stay under the pointer on a shorter last page. */}
      <DataTable
        className={cn(pages > 1 && size === 10 && "md:min-h-138")}
        footer={<Pager page={at} size={size} shown={rows.length} total={kinds.length} noun="kinds" onPage={setPage} sizes={ROW_CHOICES} onSize={setRows} />}
      >
          <thead>
            <tr>
              <th scope="col">Kind</th>
              <th scope="col" className={WIDE}>Group</th>
              <th scope="col" className="text-right">Records</th>
              <th scope="col" className={cn(WIDE, "text-right")}>Withdrawn</th>
              <th scope="col" className={cn(WIDE, "text-right")}>Verified</th>
              <th scope="col" className="text-right">Waiting</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((k) => (
              <tr key={k.kind}>
                <td>
                  <Link href={tableHref(k.kind, { state })} title={k.label} className="font-bold underline-offset-4 hover:underline">
                    {splitLabel(k.label).name}
                  </Link>
                  <span className="block text-row-meta text-muted-foreground md:hidden">{k.group}</span>
                </td>
                <td className={cn(WIDE, "text-muted-foreground")}>{k.group}</td>
                <td className="text-right">{count(k.records)}</td>
                <td className={cn(WIDE, "text-right")}>{count(k.withdrawn)}</td>
                <td className={cn(WIDE, "text-right")}>{count(k.verified_values)}</td>
                <td className="text-right">
                  {k.unverified_values ? (
                    <Link
                      href={tableHref(k.kind, { state, unverified: "true" })}
                      aria-label={`${num(k.unverified_values)} waiting: ${k.label}`}
                      className="inline-flex min-w-10 justify-center rounded-full bg-verify px-2.5 py-0.5 font-bold underline-offset-4 hover:underline"
                    >
                      {num(k.unverified_values)}
                    </Link>
                  ) : (
                    count(0)
                  )}
                </td>
              </tr>
            ))}
          </tbody>
      </DataTable>
    </section>
  );
}

function Waiting({ o, state, toQueue }: { o: Overview; state: string; toQueue: boolean }) {
  const rows = o.waiting_for_checker.filter((k) => k.unverified_values > 0).slice(0, WAITING_SHOWN);
  return (
    <Card title="Waiting most for a checker">
      {rows.length === 0 ? (
        <p className="text-note text-muted-foreground">Nothing is waiting: every value is verified.</p>
      ) : (
        <CountList
          rows={rows.map((k) => ({
            label: k.label,
            count: k.unverified_values,
            href: toQueue ? `/admin/queue?kind=${encodeURIComponent(k.kind)}` : tableHref(k.kind, { state, unverified: "true" }),
          }))}
        />
      )}
    </Card>
  );
}

function Coverage({ o }: { o: Overview }) {
  const { states, datasets } = o.coverage;
  // Eight colours at most: any further coverage state is folded into "Other".
  const shown = states.slice(0, states.length > 8 ? 7 : 8);
  const rest = states.slice(shown.length);
  return (
    <Card
      title="Coverage by dataset"
      note="How many places have each kind of data, and how far along it is."
      aside={
        <Link href="/admin/coverage" className="inline-flex items-center gap-1 text-note font-bold underline-offset-4 hover:underline">
          Open the register
          <ArrowRightIcon aria-hidden className="size-4" />
        </Link>
      }
    >
      {datasets.length === 0 ? (
        <p className="text-note text-muted-foreground">No coverage is recorded yet.</p>
      ) : (
        <>
          <Legend items={[...shown.map((st) => ({ colour: coverageColour(st.code), name: st.label })), ...(rest.length ? [{ colour: OTHER_COLOUR, name: "Other" }] : [])]} />
          <StackedBars
            title="Coverage by dataset: places in each state"
            rows={datasets.map((d) => ({
              key: d.dataset,
              label: d.label,
              segments: [
                ...shown.map((st) => ({ name: st.label, value: d.counts[st.code] ?? 0, colour: coverageColour(st.code) })),
                ...(rest.length ? [{ name: "Other", value: sum(rest.map((st) => d.counts[st.code] ?? 0)), colour: OTHER_COLOUR }] : []),
              ],
              note: `${num(d.places)} places`,
            }))}
          />
          <TableView head={["Dataset", "Places", ...states.map((st) => st.label)]} rows={datasets.map((d) => [d.label, num(d.places), ...states.map((st) => num(d.counts[st.code] ?? 0))])} />
        </>
      )}
    </Card>
  );
}
