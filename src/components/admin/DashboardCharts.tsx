"use client";

import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The dashboard's charts (admin notes N48), drawn with plain HTML and SVG: no chart library. Colours are the checked
 * reference palette (dataviz palette.md, run through its validator on the white card): blue for verified values,
 * yellow for values still showing ?, orange for values changed. Yellow and orange are below 3:1 on white, so every
 * chart also prints its numbers and has a table view; colour never carries a value alone.
 */
export const CHART_COLOURS = {
  verified: "#257de0",
  waiting: "#f2a600",
  changed: "#f47230",
  /** Context grey for "the rest" (a remainder, not a series). */
  rest: "#e8dfc4",
};
/** Categorical slots in fixed order, for coverage states. */
const SLOTS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];

const num = (n: number) => n.toLocaleString("en-IN");

/** The tooltip under the pointer (or beside the focused mark): values first, names after. */
type Tip = { x: number; y: number; rows: { colour: string; value: string; name: string }[]; title: string } | null;

function TipBox({ tip, style }: { tip: Tip; style?: CSSProperties }) {
  if (!tip) return null;
  return (
    <div role="status" className="pointer-events-none absolute z-20 min-w-40 rounded-md border-2 border-border bg-card p-2 text-row-meta shadow-md" style={style ?? { left: tip.x + 12, top: tip.y + 12 }}>
      <p className="mb-1 text-muted-foreground">{tip.title}</p>
      {tip.rows.map((r) => (
        <p key={r.name} className="flex items-center gap-2">
          <span aria-hidden="true" className="inline-block h-0.5 w-3" style={{ background: r.colour }} />
          <strong>{r.value}</strong> <span className="text-muted-foreground">{r.name}</span>
        </p>
      ))}
    </div>
  );
}

/** A legend that mirrors the marks: a box for bars, a short line for lines. */
export function Legend({ items, line = false }: { items: { colour: string; name: string }[]; line?: boolean }) {
  return (
    <ul className="flex flex-wrap gap-4 text-row-meta text-muted-foreground">
      {items.map((i) => (
        <li key={i.name} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={cn("inline-block", line ? "h-0.5 w-4" : "size-3 rounded-sm")} style={{ background: i.colour }} />
          {i.name}
        </li>
      ))}
    </ul>
  );
}

/** Every chart's numbers as a table, for screen readers, print and anyone who wants the figures. */
export function TableView({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <details className="text-note">
      <summary className="cursor-pointer text-row-meta text-muted-foreground">Show as a table</summary>
      <div className="relative mt-2 overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="text-row-meta text-muted-foreground">
              {head.map((h, i) => (
                <th key={h} className={cn("border-b border-border p-1.5", i > 0 && "text-right")}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j} className={cn("border-b border-border p-1.5", j > 0 && "text-right")}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export type Segment = { name: string; value: number; colour: string; href?: string };
export type BarRow = { key: string; label: string; href?: string; segments: Segment[]; note: string };

/**
 * Horizontal stacked bars, one row per item, scaled to the largest row (or to `max`). Each segment is a link to the
 * filtered table it counts, so the bar is its own hit target; hover and focus show every segment's value.
 */
export function StackedBars({ rows, max, title }: { rows: BarRow[]; max?: number; title: string }) {
  const [tip, setTip] = useState<Tip>(null);
  const top = max ?? Math.max(1, ...rows.map((r) => r.segments.reduce((s, x) => s + x.value, 0)));
  const show = (r: BarRow, x: number, y: number) =>
    setTip({ x, y, title: r.label, rows: r.segments.map((s) => ({ colour: s.colour, value: num(s.value), name: s.name })) });
  return (
    <div className="relative flex flex-col gap-1.5" data-chart onPointerLeave={() => setTip(null)}>
      <ul aria-label={title} className="flex flex-col gap-1.5">
        {rows.map((r) => {
          const total = r.segments.reduce((s, x) => s + x.value, 0);
          return (
            <li key={r.key} className="grid grid-cols-[minmax(7rem,11rem)_1fr] items-center gap-2 text-row-meta">
              {r.href ? (
                <Link href={r.href} className="truncate underline-offset-4 hover:underline" title={r.label}>
                  {r.label}
                </Link>
              ) : (
                <span className="truncate" title={r.label}>
                  {r.label}
                </span>
              )}
              <div className="flex items-center gap-2">
                {/* The 2px white gap between segments keeps neighbours apart; ends are rounded at 4px. */}
                <div className="flex h-4 min-w-0 gap-0.5" style={{ width: `${(100 * total) / top}%` }}>
                  {r.segments
                    .filter((s) => s.value > 0)
                    .map((s, i, list) => {
                      const style: CSSProperties = {
                        width: `${(100 * s.value) / total}%`,
                        background: s.colour,
                        borderRadius: `${i === 0 ? 4 : 0}px ${i === list.length - 1 ? 4 : 0}px ${i === list.length - 1 ? 4 : 0}px ${i === 0 ? 4 : 0}px`,
                      };
                      const label = `${r.label}: ${num(s.value)} ${s.name.toLowerCase()}`;
                      const events = {
                        onPointerMove: (e: React.PointerEvent) => {
                          const box = e.currentTarget.closest("[data-chart]")!.getBoundingClientRect();
                          show(r, e.clientX - box.left, e.clientY - box.top);
                        },
                        onFocus: (e: React.FocusEvent) => {
                          const box = e.currentTarget.closest("[data-chart]")!.getBoundingClientRect();
                          const me = e.currentTarget.getBoundingClientRect();
                          show(r, me.left - box.left, me.bottom - box.top);
                        },
                        onBlur: () => setTip(null),
                      };
                      return s.href ? (
                        <Link key={s.name} href={s.href} aria-label={label} className="block h-full outline-offset-2 hover:brightness-110" style={style} {...events} />
                      ) : (
                        <span key={s.name} role="img" aria-label={label} className="block h-full" style={style} {...events} />
                      );
                    })}
                </div>
                <span className="shrink-0 whitespace-nowrap text-muted-foreground">{r.note}</span>
              </div>
            </li>
          );
        })}
      </ul>
      <TipBox tip={tip} />
    </div>
  );
}

/** A rounded-up top for an axis: 1, 2 or 5 times a power of ten (0 → 1). */
export function niceMax(n: number): number {
  if (n <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 5, 10].map((m) => m * p).find((v) => v >= n)!;
}

/** A line through `values`, spread evenly across `w` and scaled to `max` within `h` (SVG path, y down). */
export function linePath(values: number[], w: number, h: number, max: number): string {
  const step = values.length > 1 ? w / (values.length - 1) : 0;
  return values.map((v, i) => `${i ? "L" : "M"}${(i * step).toFixed(1)} ${(h - (h * v) / max).toFixed(1)}`).join("");
}

/** Line-end labels top to bottom, each at least 14 units below the one above, so close ends do not overlap. */
export function endLabels(labels: { name: string; y: number }[]): { name: string; y: number }[] {
  const out: { name: string; y: number }[] = [];
  for (const l of [...labels].sort((a, b) => a.y - b.y)) out.push({ name: l.name, y: out.length ? Math.max(l.y, out[out.length - 1].y + 14) : l.y });
  return out;
}

export type Series = { name: string; colour: string; values: number[] };

/**
 * A line chart over days (activity): 2px lines, a recessive grid, both series named at their ends and in the legend.
 * A vertical hairline follows the pointer (or the arrow keys) to the nearest day and the tooltip lists every series.
 */
export function LineChart({ days, series, title }: { days: string[]; series: Series[]; title: string }) {
  const [at, setAt] = useState<number | null>(null);
  const W = 640;
  const H = 180;
  const PAD = { l: 40, r: 110, t: 10, b: 24 };
  const w = W - PAD.l - PAD.r;
  const h = H - PAD.t - PAD.b;
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)));
  const step = days.length > 1 ? w / (days.length - 1) : 0;
  const ticks = [0, max / 2, max];
  const dayWords = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
  const pick = (clientX: number, box: DOMRect) => {
    const x = ((clientX - box.left) / box.width) * W - PAD.l;
    setAt(Math.min(days.length - 1, Math.max(0, Math.round(step ? x / step : 0))));
  };
  return (
    <div className="relative" data-chart>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-none outline-offset-2"
        role="img"
        aria-label={`${title}: ${series.map((s) => `${s.name}, ${num(s.values.reduce((a, b) => a + b, 0))} in all`).join("; ")}`}
        tabIndex={0}
        onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
        onPointerLeave={() => setAt(null)}
        onFocus={() => setAt(days.length - 1)}
        onBlur={() => setAt(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setAt((a) => Math.max(0, (a ?? days.length - 1) - 1));
          if (e.key === "ArrowRight") setAt((a) => Math.min(days.length - 1, (a ?? 0) + 1));
        }}
      >
        <g transform={`translate(${PAD.l} ${PAD.t})`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={0} x2={w} y1={h - (h * t) / max} y2={h - (h * t) / max} stroke="#e8dfc4" strokeWidth={1} />
              <text x={-6} y={h - (h * t) / max} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px]">
                {num(t)}
              </text>
            </g>
          ))}
          {days.length > 0 && (
            <>
              <text x={0} y={h + 16} className="fill-muted-foreground text-[11px]">
                {dayWords(days[0])}
              </text>
              <text x={w} y={h + 16} textAnchor="end" className="fill-muted-foreground text-[11px]">
                {dayWords(days[days.length - 1])}
              </text>
            </>
          )}
          {series.map((s) => (
            <path key={s.name} d={linePath(s.values, w, h, max)} fill="none" stroke={s.colour} strokeWidth={2} strokeLinejoin="round" />
          ))}
          {/* End labels, kept apart when the lines end close together. */}
          {endLabels(series.map((s) => ({ name: s.name, y: h - (h * (s.values[s.values.length - 1] ?? 0)) / max }))).map((l) => (
            <text key={l.name} x={w + 8} y={l.y} dy="0.32em" className="fill-foreground text-[11px]">
              {l.name}
            </text>
          ))}
          {at !== null && (
            <g>
              <line x1={at * step} x2={at * step} y1={0} y2={h} stroke="#6b6553" strokeWidth={1} />
              {series.map((s) => (
                <circle key={s.name} cx={at * step} cy={h - (h * s.values[at]) / max} r={4} fill={s.colour} stroke="#ffffff" strokeWidth={2} />
              ))}
            </g>
          )}
        </g>
      </svg>
      {at !== null && (
        <TipBox
          // Beside the hairline: on its right, or on its left in the right half so it stays inside the card.
          style={(() => {
            const pct = (100 * (PAD.l + at * step)) / W;
            return pct > 55 ? { right: `calc(${100 - pct}% + 12px)`, top: 8 } : { left: `calc(${pct}% + 12px)`, top: 8 };
          })()}
          tip={{
            x: 0,
            y: 0,
            title: new Date(days[at]).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "UTC" }),
            rows: series.map((s) => ({ colour: s.colour, value: num(s.values[at]), name: s.name })),
          }}
        />
      )}
    </div>
  );
}

/** A stat with an optional link to the list it counts. */
export function Tile({ label, value, note, href }: { label: string; value: ReactNode; note?: ReactNode; href?: string }) {
  // A <dl> may hold only <div> groups of <dt>/<dd>: a linked tile keeps that, and its label's link covers the whole tile.
  return (
    <div className={cn("relative flex flex-col rounded-md border-2 border-border bg-card p-3", href && "hover:bg-accent")}>
      <dt className="text-row-meta text-muted-foreground">
        {href ? (
          <Link href={href} className="after:absolute after:inset-0 after:rounded-md">
            {label}
          </Link>
        ) : (
          label
        )}
      </dt>
      <dd className="text-section-title font-bold">{value}</dd>
      {note && <dd className="text-row-meta text-muted-foreground">{note}</dd>}
    </div>
  );
}

export const coverageColour = (i: number) => SLOTS[i] ?? "#8a8a8a";
