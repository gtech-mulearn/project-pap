"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { canEdit, isoToDmy, parseValue, staff } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { codeLabel, kindLabel } from "./catalogue";
import { WORKED_OUT, workedText } from "./RecordFinder";
import { useSections } from "./RecordSections";
import { Badge, Crumbs, ErrorNote, Labelled, Loading, ReasonAction, inputClass, searchRecords, useKinds, useRecordTitle, withAccepted } from "./parts";
import { SearchSelect } from "./SearchSelect";

/** A code with its words (a state's `code` is null for "Not recorded"). */
type Coded = { code: string | null; label: string; meaning?: string };
type Ref = { id: string; label: string };
type Cell = { state: Coded | null; inherited: boolean; inherited_from: Ref | null; last_checked_on: string | null; holds: unknown };
type Grid = {
  period: Coded;
  periods: Coded[];
  datasets: Coded[];
  states: Coded[];
  summary: { dataset: Coded; counts: Record<string, number> }[];
  total: number;
  page: number;
  pages: number;
  places: { id: string; label: string; level: Coded; cells: Record<string, Cell> }[];
};
type Entry = {
  period: Coded;
  state: Coded;
  last_checked_on: string | null;
  source: { id: string; label: string; link: string | null } | null;
  rti_request: { id: string; label: string; reference: string | null; closed: boolean } | null;
};
/** shortcut: `inherited` has no documented example and the dev register had no rows on 21-12-2026; read like a grid cell (`state`, `inherited_from`), check once a row is saved. */
type Inherited = { state?: Coded; inherited_from?: Ref | null; last_checked_on?: string | null } | null;
type Register = { place: Ref; period: Coded; datasets: { dataset: Coded; entries: Entry[]; inherited: Inherited }[] };
type Change = { place: string; label: string; before: Coded; after: Coded };
type Rti = { id: string; request_reference: string | null; office: unknown; filed_on: string | null; due_on: string | null; state: string; closed_at: string | null };

/** The kinds a coverage entry can be about. */
const PLACE_KINDS = ["constituency", "district", "local_body", "ward"];
const LEVELS = [
  ["lok_sabha", "Lok Sabha seats"],
  ["assembly", "Assembly seats"],
  ["district", "Districts"],
  ["local_body", "Local bodies"],
  ["ward", "Wards"],
] as const;

/** "RTI 12/2026 to LSGD, filed 01-12-2026, reply due 31-12-2026 · open" (N49: an RTI request as a readable line). */
function rtiLabel(r: Rti): string {
  const office = typeof r.office === "object" && r.office ? ((r.office as Record<string, string>).en ?? "") : String(r.office ?? "");
  const parts = [`RTI${r.request_reference ? ` ${r.request_reference}` : ""}${office ? ` to ${office}` : ""}`];
  if (r.filed_on) parts.push(`filed ${r.filed_on}`);
  if (r.due_on) parts.push(`reply due ${r.due_on}`);
  return `${parts.join(", ")} · ${r.closed_at ? "closed" : codeLabel(r.state)}`;
}

/** The register's states: code, words, meaning and icon (API reference §35, Coverage), so a state never rests on colour alone. */
const STATES = [
  ["available", "Available", "We hold all of it.", "✓"],
  ["partial", "Partly available", "We hold some of it.", "◐"],
  ["missing", "Missing", "Nobody has published it, or we cannot find it.", "✕"],
  ["requested", "Requested by RTI", "We asked for it under the RTI Act.", "✉"],
  ["not_added_yet", "Not added yet", "It exists, but we have not entered it yet.", "…"],
  ["later_phase", "Later phase", "Planned for a later phase.", "→"],
] as const;
const NOT_RECORDED = ["", "Not recorded", "Nobody has recorded it yet.", "·"] as const;
const iconOf = (code: string | null | undefined) => (STATES.find(([c]) => c === code) ?? NOT_RECORDED)[3];

/** A date typed day first as the API's YYYY-MM-DD ("" when empty, null when not a real date). */
const isoDate = (typed: string): string | null => {
  const d = parseValue({ key: "date", type: "date", label: "", required: false }, typed);
  return d.error ? null : ((d.value as string | undefined) ?? "");
};

/** One grid row per place, one column per dataset, as CSV text (the API has no coverage export, N49). */
export function coverageCsv(datasets: Coded[], places: Grid["places"]): string {
  // A cell starting with = + - @ would run as a formula in a spreadsheet: prefix it so it stays text.
  const field = (v: string) => {
    const safe = /^[=+\-@]/.test(v) ? `'${v}` : v;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const head = ["Place", "Place ID", "Kind of place", ...datasets.map((d) => d.label)];
  const rows = places.map((p) => [
    p.label,
    p.id,
    p.level.label,
    ...datasets.map((d) => {
      const c = p.cells[d.code ?? ""];
      const words = c?.state?.label ?? "Not recorded";
      return c?.inherited ? `${words} (from ${c.inherited_from?.label ?? "a place around it"})` : words;
    }),
  ]);
  return [head, ...rows].map((r) => r.map(field).join(",")).join("\r\n") + "\r\n";
}

/**
 * Used only when an answer brings no dataset list (list `coverage_dataset` of the PAP xl sheet template v2). The server
 * still checks the code, so a list that falls behind only refuses a save, never stores a wrong one.
 */
const DATASETS = [
  "seats", "local_bodies", "wards", "which_seat_each_body_or_ward_lies_in", "boundaries", "place_photos", "mps", "mlas",
  "ward_members_and_local_body_heads", "local_body_posts", "house_and_council_terms", "parties", "alliance_membership",
  "elections", "results_assembly_and_lok_sabha", "results_local_bodies", "candidates", "affidavits_mla_and_mp_candidates",
  "affidavits_ward_members", "criminal_cases", "manifestos", "promises", "evidence_links", "government_claims",
  "works_mp_fund", "works_mla_fund", "works_local_plan", "works_state_budget", "works_other_schemes", "site_checks",
  "fund_schemes", "fund_totals", "local_body_loans", "state_debt", "mp_questions_and_attendance", "assembly_questions",
  "council_minutes", "rti_requests", "ward_sabha_visits",
];
const datasetList = (list?: Coded[]): Coded[] => (list?.length ? list : DATASETS.map((code) => ({ code, label: codeLabel(code) })));

const TONE: Record<string, "ok" | "warn" | "muted" | "bad"> = { available: "ok", partial: "warn", requested: "warn", missing: "bad" };

/** A state as colour, icon and words; an inherited state (from a place around it) is shown lighter. */
function StateBadge({ state, inherited = false }: { state: Coded | null | undefined; inherited?: boolean }) {
  return (
    <span className={cn("inline-flex", inherited && "opacity-60")}>
      <Badge tone={TONE[state?.code ?? ""] ?? "muted"}>
        <span aria-hidden="true">{iconOf(state?.code)} </span>
        {state?.label ?? "Not recorded"}
      </Badge>
    </span>
  );
}

/** What each state means, above the grid (N49). */
function StateLegend() {
  return (
    <details className="text-note" open>
      <summary className="cursor-pointer font-bold">What the states mean</summary>
      <ul className="mt-2 grid gap-1 sm:grid-cols-2">
        {[...STATES, NOT_RECORDED].map(([code, label, meaning]) => (
          <li key={label} className="flex flex-wrap items-center gap-2">
            <StateBadge state={code ? { code, label } : null} />
            <span className="text-row-meta text-muted-foreground">{meaning}</span>
          </li>
        ))}
        <li className="flex flex-wrap items-center gap-2">
          <StateBadge state={{ code: "available", label: "Available" }} inherited />
          <span className="text-row-meta text-muted-foreground">Lighter: taken from a place around it, as it has no entry of its own.</span>
        </li>
      </ul>
    </details>
  );
}

/** What PAP holds, where the API counts it (a local body's wards, a district's local bodies). */
function holdsText(holds: unknown): string | null {
  if (typeof holds === "number" || typeof holds === "string") return String(holds);
  if (holds && typeof holds === "object" && "label" in holds) return String((holds as { label: unknown }).label);
  return null;
}

/**
 * The coverage register (§35): what PAP holds for each dataset at each place, which drives the public "Not added yet"
 * and "Requested by RTI" states. The grid shows every place (GET /coverage/grid); picking a place opens its own view
 * (GET /coverage?place=). An editor sets a state at one or many places with PUT /staff/v1/coverage.
 */
export function CoverageRegister({ initialPlace = "" }: { initialPlace?: string }) {
  const [period, setPeriod] = useState("current");
  const [place, setPlace] = useState(initialPlace);
  /** The dataset of the cell clicked, picked in the one-place view. */
  const [focus, setFocus] = useState("");
  const placeHeading = useRef<HTMLHeadingElement>(null);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Crumbs items={[{ label: "Coverage register" }]} />
        <h1 className="text-panel-title font-bold">Coverage register</h1>
        <p className="mt-1 text-note text-muted-foreground">
          What PAP holds for each dataset at a place. Public pages read it to say &ldquo;Not added yet&rdquo; or
          &ldquo;Requested by RTI&rdquo;. A place with no entry of its own takes the entry of a place around it.
        </p>
      </div>
      <CoverageGrid
        period={period}
        setPeriod={setPeriod}
        onOpen={(id, dataset = "") => {
          setPlace(id);
          setFocus(dataset);
          placeHeading.current?.focus();
          placeHeading.current?.scrollIntoView({ block: "start" });
        }}
      />
      <PlaceView place={place} setPlace={(id) => (setPlace(id), setFocus(""))} focus={focus} period={period} headingRef={placeHeading} />
    </div>
  );
}

type Pick = { place: string; label: string; dataset: string };
const cellKey = (place: string, dataset: string) => `${place}\u0000${dataset}`;

function CoverageGrid({ period, setPeriod, onOpen }: { period: string; setPeriod: (p: string) => void; onOpen: (id: string, dataset?: string) => void }) {
  const me = useMe();
  const kinds = useKinds();
  const [level, setLevel] = useState("");
  const [within, setWithin] = useState("");
  const [withinLabel, setWithinLabel] = useState("");
  const [q, setQ] = useState("");
  const [typed, setTyped] = useState("");
  const [dataset, setDataset] = useState("");
  const [cellState, setCellState] = useState("");
  const [page, setPage] = useState(1);
  /** Picked cells (place and dataset), kept across pages and filters. */
  const [picked, setPicked] = useState<Map<string, Pick>>(new Map());
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<unknown>(null);

  const params = new URLSearchParams(
    Object.entries({ level, within, q, dataset, coverage_state: cellState, period, page: String(page) }).filter(([, v]) => v),
  ).toString();
  const grid = useQuery({
    queryKey: ["staff", "coverage", "grid", params],
    queryFn: () => staff<Grid>(`coverage/grid?${params}`),
    placeholderData: keepPreviousData,
  });
  const data = grid.data;
  const filter = (set: (v: string) => void) => (v: string) => (set(v), setPage(1));
  const stateWords = (code: string) => data?.states.find((s) => s.code === code)?.label ?? codeLabel(code);
  const cellsOf = (places: Grid["places"], datasets: Coded[]): Pick[] => places.flatMap((p) => datasets.map((d) => ({ place: p.id, label: p.label, dataset: d.code ?? "" })));
  const allPicked = (list: Pick[]) => list.length > 0 && list.every((c) => picked.has(cellKey(c.place, c.dataset)));
  const pick = (list: Pick[], on: boolean) =>
    setPicked((was) => {
      const next = new Map(was);
      for (const c of list) {
        if (on) next.set(cellKey(c.place, c.dataset), c);
        else next.delete(cellKey(c.place, c.dataset));
      }
      return next;
    });
  // The picked cells by dataset: one save per dataset, each for its places.
  const groups = [...picked.values()].reduce<{ dataset: string; places: string[] }[]>((out, c) => {
    const g = out.find((x) => x.dataset === c.dataset);
    if (g) g.places.push(c.place);
    else out.push({ dataset: c.dataset, places: [c.place] });
    return out;
  }, []);
  const pickedPlaces = new Set([...picked.values()].map((c) => c.place));
  const tooMany = groups.some((g) => g.places.length > 500);

  /** Every page of the grid with these filters, as a CSV file made here (the API has no coverage export). */
  const exportCsv = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const all: Grid["places"] = [];
      let first: Grid | null = null;
      for (let n = 1; n <= (first?.pages ?? 1) && n <= 100; n++) {
        const pageQuery = new URLSearchParams(Object.entries({ level, within, q, dataset, coverage_state: cellState, period, page: String(n), page_size: "200" }).filter(([, v]) => v));
        const g = await staff<Grid>(`coverage/grid?${pageQuery}`);
        first ??= g;
        all.push(...g.places);
      }
      const url = URL.createObjectURL(new Blob([coverageCsv(first?.datasets ?? [], all)], { type: "text/csv;charset=utf-8" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: `coverage-${period}.csv` });
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setExportError(e);
    } finally {
      setExporting(false);
    }
  };

  return (
    <section aria-labelledby="coverage-grid" className="flex flex-col gap-3">
      <h2 id="coverage-grid" className="font-bold">
        Every place
      </h2>
      <form
        className="grid gap-3 sm:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          filter(setQ)(typed.trim());
        }}
      >
        <Labelled id="grid-q" label="Place name or ID">
          <div className="flex gap-2">
            <input id="grid-q" className={inputClass} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Kochi" />
            <Button type="submit" variant="outline">
              Search
            </Button>
          </div>
        </Labelled>
        <Labelled id="grid-level" label="Kind of place">
          <select id="grid-level" className={inputClass} value={level} onChange={(e) => filter(setLevel)(e.target.value)}>
            <option value="">Every kind</option>
            {LEVELS.map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </Labelled>
        <Labelled id="grid-within" label="Inside a place" hint="For example a local body, to see its wards.">
          <SearchSelect
            id="grid-within"
            value={within}
            selectedLabel={withinLabel}
            searchKey={PLACE_KINDS}
            search={(text) => searchRecords(PLACE_KINDS, text, (c) => kindLabel(kinds.data, c))}
            onChange={(id, o) => {
              filter(setWithin)(id);
              setWithinLabel(o?.label ?? "");
            }}
          />
        </Labelled>
        <Labelled id="grid-dataset" label="Dataset">
          <select id="grid-dataset" className={inputClass} value={dataset} onChange={(e) => filter(setDataset)(e.target.value)}>
            <option value="">Every dataset</option>
            {datasetList(dataset ? undefined : data?.datasets).map((d) => (
              <option key={d.code} value={d.code ?? ""}>
                {d.label}
              </option>
            ))}
          </select>
        </Labelled>
        <Labelled id="grid-state" label="Has a dataset that is">
          <select id="grid-state" className={inputClass} value={cellState} onChange={(e) => filter(setCellState)(e.target.value)}>
            <option value="">Any state</option>
            {STATES.map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
            <option value="not_recorded">Not recorded</option>
          </select>
        </Labelled>
        <Labelled id="grid-period" label="Period">
          <select id="grid-period" className={inputClass} value={period} onChange={(e) => (setPeriod(e.target.value), setPage(1))}>
            {(data?.periods.length ? data.periods : [{ code: "current", label: "Current" }]).map((p) => (
              <option key={p.code} value={p.code ?? ""}>
                {p.label}
              </option>
            ))}
          </select>
        </Labelled>
      </form>
      <StateLegend />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" disabled={exporting || !data?.total} onClick={() => void exportCsv()}>
          {exporting ? "Making the CSV…" : "Export CSV"}
        </Button>
        <span className="text-row-meta text-muted-foreground">Every place that matches these filters, one column per dataset.</span>
      </div>
      <ErrorNote error={exportError} />
      {grid.isPending && <Loading label="Loading the places…" />}
      <ErrorNote error={grid.error} />
      {data && data.places.length === 0 && <p className="text-note">No place matches these filters.</p>}
      {data && data.places.length > 0 && (
        <div className="relative overflow-x-auto">
          <table className="w-full text-left text-note">
            <caption className="sr-only">
              Coverage of each place for the period {data.period.label}. Places down the side, datasets across the top.
            </caption>
            <thead className="text-row-meta text-muted-foreground">
              <tr>
                <th scope="col" className="py-1 pr-2">
                  <input
                    type="checkbox"
                    aria-label="Pick every cell on this page"
                    checked={allPicked(cellsOf(data.places, data.datasets))}
                    onChange={(e) => pick(cellsOf(data.places, data.datasets), e.target.checked)}
                  />
                </th>
                <th scope="col" className="py-1 pr-4">
                  Place
                </th>
                {data.datasets.map((d) => (
                  <th key={d.code} scope="col" className="min-w-36 py-1 pr-4">
                    <label className="flex items-start gap-1.5">
                      <input
                        type="checkbox"
                        className="mt-0.5"
                        aria-label={`Pick ${d.label} at every place on this page`}
                        checked={allPicked(cellsOf(data.places, [d]))}
                        onChange={(e) => pick(cellsOf(data.places, [d]), e.target.checked)}
                      />
                      {d.label}
                    </label>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.places.map((p) => (
                <tr key={p.id} className="border-t border-border align-top">
                  <td className="py-1.5 pr-2">
                    <input
                      type="checkbox"
                      aria-label={`Pick every dataset at ${p.label}`}
                      checked={allPicked(cellsOf([p], data.datasets))}
                      onChange={(e) => pick(cellsOf([p], data.datasets), e.target.checked)}
                    />
                  </td>
                  <th scope="row" className="py-1.5 pr-4 font-normal">
                    <button type="button" className="text-left underline" onClick={() => onOpen(p.id)}>
                      {p.label}
                    </button>
                    <span className="block text-row-meta text-muted-foreground">{p.level.label}</span>
                  </th>
                  {data.datasets.map((d) => {
                    const cell = p.cells[d.code ?? ""];
                    const holds = holdsText(cell?.holds);
                    return (
                      <td key={d.code} className={cn("py-1.5 pr-4", picked.has(cellKey(p.id, d.code ?? "")) && "bg-accent")}>
                        <span className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            aria-label={`Pick ${d.label} at ${p.label}`}
                            checked={picked.has(cellKey(p.id, d.code ?? ""))}
                            onChange={(e) => pick([{ place: p.id, label: p.label, dataset: d.code ?? "" }], e.target.checked)}
                          />
                          <button type="button" className="text-left" aria-label={`Open ${p.label}, ${d.label}: ${cell?.state?.label ?? "Not recorded"}`} onClick={() => onOpen(p.id, d.code ?? "")}>
                            <StateBadge state={cell?.state} inherited={cell?.inherited} />
                          </button>
                        </span>
                        <span className="block text-row-meta text-muted-foreground">
                          {cell?.inherited && <span className="block">From {cell.inherited_from?.label ?? "a place around it"}</span>}
                          {cell?.last_checked_on && <span className="block">Checked {cell.last_checked_on}</span>}
                          {holds && <span className="block">Holds {holds}</span>}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
            {data.summary.length > 0 && (
              <tfoot className="text-row-meta">
                <tr className="border-t-2 border-border align-top">
                  <th scope="row" colSpan={2} className="py-1.5 pr-4">
                    Every place that matches, by state
                  </th>
                  {data.datasets.map((d) => {
                    const counts = Object.entries(data.summary.find((s) => s.dataset.code === d.code)?.counts ?? {});
                    return (
                      <td key={d.code} className="py-1.5 pr-4">
                        {counts.length ? counts.map(([code, n]) => <span key={code} className="block">{`${stateWords(code)}: ${n}`}</span>) : "—"}
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
      {data && data.pages > 1 && (
        <div className="flex items-center gap-3 text-note">
          <Button type="button" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <span>
            Page {data.page} of {data.pages} · {data.total} places
          </span>
          <Button type="button" variant="outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
      {picked.size > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3 text-note" role="status">
            <span>
              {picked.size} {picked.size === 1 ? "cell" : "cells"} picked: {groups.length} {groups.length === 1 ? "dataset" : "datasets"} at {pickedPlaces.size}{" "}
              {pickedPlaces.size === 1 ? "place" : "places"}
              {tooMany ? ". At most 500 places can be set for one dataset at once." : "."}
            </span>
            <Button type="button" variant="outline" onClick={() => setPicked(new Map())}>
              Clear the picks
            </Button>
          </div>
          {canEdit(me) ? (
            !tooMany && (
              <SetCoverage
                key={[...picked.keys()].join("|")}
                title="Set coverage for the picked cells"
                places={[...pickedPlaces]}
                groups={groups}
                placeName={pickedPlaces.size === 1 ? [...picked.values()][0].label : `${pickedPlaces.size} places`}
                datasets={datasetList(data?.datasets)}
                periods={data?.periods ?? []}
                period={period}
              />
            )
          ) : (
            <p className="text-note">Changing the register needs the editor role.</p>
          )}
        </div>
      )}
    </section>
  );
}

function PlaceView({
  place,
  setPlace,
  focus,
  period,
  headingRef,
}: {
  place: string;
  setPlace: (id: string) => void;
  focus: string;
  period: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const me = useMe();
  const kinds = useKinds();
  const placeTitle = useRecordTitle(place || undefined);
  const register = useQuery({
    queryKey: ["staff", "coverage", "place", place, period],
    enabled: !!place,
    queryFn: () => staff<Register>(`coverage?place=${encodeURIComponent(place)}&period=${encodeURIComponent(period)}`),
  });
  const name = register.data?.place?.label ?? placeTitle ?? "this place";

  return (
    <section aria-labelledby="coverage-place-view" className="flex flex-col gap-3">
      <h2 id="coverage-place-view" ref={headingRef} tabIndex={-1} className="font-bold outline-none">
        One place
      </h2>
      <div className="max-w-xl">
        <Labelled id="coverage-place" label="Place" hint="Pick a place in the grid, or type 2 or more letters of its name here.">
          <SearchSelect
            id="coverage-place"
            value={place}
            selectedLabel={register.data?.place?.label ?? placeTitle}
            searchKey={PLACE_KINDS}
            placeholder="Kochi Corporation"
            search={(q) => searchRecords(PLACE_KINDS, q, (c) => kindLabel(kinds.data, c))}
            onChange={(id) => setPlace(id)}
          />
        </Labelled>
      </div>
      {place && <PlaceHeader place={place} />}
      {register.isFetching && !register.data && <Loading label="Loading the register…" />}
      <ErrorNote error={register.error} />
      {register.data && <RegisterTable register={register.data} placeName={name} focus={focus} />}
      {register.data &&
        (canEdit(me) ? (
          <SetCoverage
            key={`${place}/${focus}`}
            places={[place]}
            placeName={name}
            datasets={datasetList(register.data.datasets.map((d) => d.dataset))}
            startDataset={focus}
            periods={[]}
            period={period}
          />
        ) : (
          <p className="text-note">Changing the register needs the editor role.</p>
        ))}
    </section>
  );
}

/** The place's kind and what the server works out for it: its district, wards, seats (N49). */
function PlaceHeader({ place }: { place: string }) {
  const kinds = useKinds();
  const sections = useSections(place);
  const row = sections.data?.record;
  if (!row) return null;
  const kind = String(row.kind ?? "");
  const facts = (WORKED_OUT[kind] ?? []).flatMap((c) => {
    const v = row[c.key];
    if (v === undefined || v === null) return [];
    return [`${c.title}: ${c.text && typeof v === "object" ? c.text(v as Record<string, unknown>) : workedText(v)}`];
  });
  return (
    <p className="text-note">
      <strong>{kindLabel(kinds.data, kind)}</strong>
      {facts.length > 0 && <span className="text-muted-foreground"> · {facts.join(" · ")}</span>}{" "}
      <a className="underline" href={`/admin/record?id=${encodeURIComponent(place)}`}>
        Open its record
      </a>
    </p>
  );
}

function RegisterTable({ register, placeName, focus }: { register: Register; placeName: string; focus: string }) {
  if (register.datasets.length === 0) {
    return <p className="text-note">No entry for {placeName} yet, and none from a place around it.</p>;
  }
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full text-left text-note">
        <caption className="sr-only">Coverage of {placeName}, each dataset and period.</caption>
        <thead className="text-row-meta text-muted-foreground">
          <tr>
            <th scope="col" className="py-1 pr-4">Dataset</th>
            <th scope="col" className="py-1 pr-4">Period</th>
            <th scope="col" className="py-1 pr-4">State</th>
            <th scope="col" className="py-1 pr-4">Last checked</th>
            <th scope="col" className="py-1 pr-4">Source</th>
            <th scope="col" className="py-1 pr-4">RTI request</th>
          </tr>
        </thead>
        <tbody>
          {register.datasets.map(({ dataset, entries, inherited }) =>
            entries.length === 0 ? (
              <tr key={dataset.code} className={cn("border-t border-border", dataset.code === focus && "bg-accent")}>
                <th scope="row" className="py-1.5 pr-4 font-normal">{dataset.label}</th>
                <td className="py-1.5 pr-4">{register.period.label}</td>
                <td className="py-1.5 pr-4" colSpan={4}>
                  <StateBadge state={inherited?.state} inherited={!!inherited} />
                  {inherited && <span className="ml-2 text-row-meta text-muted-foreground">From {inherited.inherited_from?.label ?? "a place around it"}</span>}
                </td>
              </tr>
            ) : (
              entries.map((e, i) => (
                <tr key={`${dataset.code}/${e.period.code}`} className={cn("border-t border-border", dataset.code === focus && "bg-accent")}>
                  <th scope="row" className="py-1.5 pr-4 font-normal">{i === 0 ? dataset.label : <span className="sr-only">{dataset.label}</span>}</th>
                  <td className="py-1.5 pr-4">{e.period.label}</td>
                  <td className="py-1.5 pr-4">
                    <StateBadge state={e.state} />
                  </td>
                  <td className="py-1.5 pr-4">{e.last_checked_on ?? "—"}</td>
                  <td className="py-1.5 pr-4 break-all">
                    {e.source ? (
                      <a className="underline" href={`/admin/record?id=${encodeURIComponent(e.source.id)}`}>
                        {e.source.label}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="py-1.5 pr-4">
                    {e.rti_request ? (
                      <a className="underline" href={`/admin/record?id=${encodeURIComponent(e.rti_request.id)}`}>
                        {e.rti_request.label}
                        {e.rti_request.closed && " (closed)"}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Sets one dataset's state for one period at one or many places (PUT /staff/v1/coverage, `places` up to 500).
 * "Requested by RTI" names the RTI request; a check date never moves back.
 */
function SetCoverage({
  title,
  places,
  groups,
  placeName,
  datasets,
  startDataset,
  periods,
  period: startPeriod,
}: {
  title?: string;
  places: string[];
  /** Picked grid cells by dataset: each dataset is set at its own places (one PUT each). */
  groups?: { dataset: string; places: string[] }[];
  placeName: string;
  datasets: Coded[];
  startDataset?: string;
  periods: Coded[];
  period: string;
}) {
  const client = useQueryClient();
  const [picked, setDataset] = useState(startDataset || datasets[0]?.code || "");
  const dataset = datasets.some((d) => d.code === picked) ? picked : (datasets[0]?.code ?? "");
  const runs = groups ?? [{ dataset, places }];
  const nameOf = (code: string) => datasets.find((d) => d.code === code)?.label ?? codeLabel(code);
  const datasetName = runs.map((r) => nameOf(r.dataset)).join(", ");
  const [state, setState] = useState<string>("available");
  const stateName = STATES.find(([code]) => code === state)?.[1] ?? codeLabel(state);
  const [filing, setFiling] = useState(false);
  const [period, setPeriod] = useState(startPeriod);
  const [inside, setInside] = useState(false);
  const [checkedOn, setCheckedOn] = useState("");
  const [rti, setRti] = useState("");
  const [source, setSource] = useState("");
  const [sourceLabel, setSourceLabel] = useState("");
  const one = places.length === 1;
  const rtis = useQuery({
    queryKey: ["staff", "rti-requests", one ? places[0] : ""],
    enabled: state === "requested",
    // Many places: the whole RTI register, as a request may cover a place around them.
    queryFn: async () => (await staff<{ requests: Rti[] }>(one ? `rti-requests?place=${encodeURIComponent(places[0])}` : "rti-requests")).requests,
  });
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [changes, setChanges] = useState<Change[]>([]);

  const needsRti = state === "requested" && !rti;
  const checked = isoDate(checkedOn);
  const body = (reason: string, run: { dataset: string; places: string[] }) => ({
    ...(run.places.length === 1 ? { place_id: run.places[0] } : { places: run.places }),
    dataset_code: run.dataset,
    state,
    period: period.trim() || "current",
    reason,
    ...(inside && { include_inside: true }),
    ...(checked && { checked_on: checked }),
    ...(state === "requested" && rti && { rti_request_id: rti }),
    ...(source && { source_id: source }),
  });

  /** Each dataset's PUT in turn; the answers' changes together. */
  const put = async (reason: string, check: boolean, accept: string[] = []) => {
    const all: Change[] = [];
    for (const run of runs) {
      const answer = await staff<{ changes?: Change[] }>("coverage", { method: "PUT", body: check ? body(reason, run) : withAccepted(body(reason, run), accept), check });
      all.push(...(answer.changes ?? []).map((c) => (runs.length > 1 ? { ...c, label: `${c.label} · ${nameOf(run.dataset)}` } : c)));
    }
    return all;
  };

  const save = async (reason: string, accept: string[]) => {
    setBusy(true);
    setError(null);
    try {
      const done = await put(reason, false, accept);
      const n = done.length || runs.reduce((k, r) => k + r.places.length, 0);
      setSaved(`${datasetName}: ${stateName} at ${n} ${n === 1 ? "place" : "places"}`);
      setAsking(false);
      await client.invalidateQueries({ queryKey: ["staff", "coverage"] });
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  const id = (name: string) => `coverage-${one ? "one" : "many"}-${name}`;
  return (
    <section aria-labelledby={id("title")} className="flex flex-col gap-3 rounded-md border-2 border-border bg-card p-4">
      <h3 id={id("title")} className="font-bold">
        {title ?? <>Set a dataset&rsquo;s state at {placeName}</>}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2">
        {groups ? (
          <p className="text-note sm:col-span-2">
            {groups.map((g) => `${nameOf(g.dataset)} at ${g.places.length} ${g.places.length === 1 ? "place" : "places"}`).join("; ")}.
          </p>
        ) : (
          <Labelled id={id("dataset")} label="Dataset (required)">
            <select id={id("dataset")} className={inputClass} value={dataset} onChange={(e) => setDataset(e.target.value)}>
              {datasets.map((d) => (
                <option key={d.code} value={d.code ?? ""}>
                  {d.label}
                </option>
              ))}
            </select>
          </Labelled>
        )}
        <fieldset className="flex flex-col gap-1.5 sm:col-span-2">
          <legend className="mb-1 text-note font-bold">State (required)</legend>
          {STATES.map(([code, label, meaning]) => (
            <label key={code} className="flex items-start gap-2 text-note">
              <input type="radio" className="mt-1" name={id("state")} checked={state === code} onChange={() => setState(code)} />
              <span>
                <StateBadge state={{ code, label }} /> <span className="text-row-meta text-muted-foreground">{meaning}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <Labelled id={id("period")} label="Period" hint="current, a year such as 2026, or a term such as 2025-30.">
          <input id={id("period")} className={inputClass} value={period} list={id("periods")} onChange={(e) => setPeriod(e.target.value)} />
          <datalist id={id("periods")}>
            {periods.map((p) => (
              <option key={p.code} value={p.code ?? ""}>
                {p.label}
              </option>
            ))}
          </datalist>
        </Labelled>
        <Labelled id={id("checked")} label="Checked on" hint="Today when left empty; never in the future: 31-03-2026." error={checked === null ? "Use a real date as DD-MM-YYYY." : undefined}>
          <input id={id("checked")} inputMode="numeric" className={inputClass} placeholder="31-03-2026" value={checkedOn} onChange={(e) => setCheckedOn(e.target.value)} />
        </Labelled>
        <Labelled id={id("source")} label="Where it comes from" hint="Optional: the source that shows what is held. Type part of its title or link.">
          <SearchSelect
            id={id("source")}
            value={source}
            selectedLabel={sourceLabel}
            searchKey="source_record"
            search={(q) => searchRecords(["source_record"], q, () => "Source")}
            onChange={(v, o) => {
              setSource(v);
              setSourceLabel(o?.label ?? "");
            }}
          />
        </Labelled>
        {state === "requested" && (
          <div className="flex flex-col gap-2 sm:col-span-2">
            <Labelled id={id("rti")} label="RTI request (required for Requested by RTI)" hint={rtis.data?.length === 0 ? "No RTI request is on record." : undefined}>
              <SearchSelect id={id("rti")} value={rti} onChange={setRti} options={(rtis.data ?? []).map((r) => ({ value: r.id, label: rtiLabel(r) }))} />
            </Labelled>
            {one && !filing && (
              <Button type="button" variant="outline" className="self-start" onClick={() => setFiling(true)}>
                + File a new RTI request
              </Button>
            )}
            {!one && <p className="text-row-meta text-muted-foreground">To file a new RTI request, open one place: a request names one place.</p>}
            {one && filing && (
              <RtiForm
                place={places[0]}
                placeName={placeName}
                onCancel={() => setFiling(false)}
                onFiled={async (newId) => {
                  setFiling(false);
                  await client.invalidateQueries({ queryKey: ["staff", "rti-requests"] });
                  setRti(newId);
                }}
              />
            )}
          </div>
        )}
        <label className="flex items-start gap-2 text-note sm:col-span-2">
          <input type="checkbox" checked={inside} onChange={(e) => setInside(e.target.checked)} />
          <span>Also set the places inside {one ? "it" : "them"}, such as a local body&rsquo;s wards.</span>
        </label>
      </div>
      {saved && (
        <p className="text-note" role="status">
          Saved {saved}. Public pages show it within about 7 minutes.
        </p>
      )}
      {asking ? (
        <ReasonAction
          label="Save to the register"
          busyLabel="Saving…"
          onSubmit={save}
          onPreview={async (reason) => {
            const all = await put(reason, true);
            setChanges(all);
            return { changes: all };
          }}
          effect={
            <>
              <p>
                {placeName}: <strong>{datasetName}</strong> for the period <strong>{period.trim() || "current"}</strong> will be set to <strong>{stateName}</strong>.
                {!inside && " Places inside with no entry of their own take this state too."} Public pages show it within about 7 minutes.
              </p>
              {changes.length > 0 && (
                <ul aria-label="Changes" className="mt-2 max-h-60 overflow-y-auto">
                  {changes.map((c) => (
                    <li key={c.place}>
                      {c.label}: {c.before.label} → {c.after.label}
                    </li>
                  ))}
                </ul>
              )}
            </>
          }
          error={error}
          busy={busy}
          onCancel={() => setAsking(false)}
        />
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" disabled={needsRti || !runs.every((r) => r.dataset) || checked === null} onClick={() => setAsking(true)}>
            Save to the register
          </Button>
          {needsRti && <span className="text-row-meta text-muted-foreground">Pick the RTI request first: Requested by RTI must name it.</span>}
        </div>
      )}
    </section>
  );
}

/** POST /rti-requests (§35): a new RTI request for one place, previewed first; once filed it is picked for the coverage entry. */
function RtiForm({ place, placeName, onCancel, onFiled }: { place: string; placeName: string; onCancel: () => void; onFiled: (id: string) => Promise<void> }) {
  const lists = useQuery({
    queryKey: ["staff", "lists"],
    queryFn: () => staff<{ lists: Record<string, { code: string; label: string }[]> }>("lists"),
    staleTime: Infinity,
  });
  const topics = lists.data?.lists.rti_topic ?? [];
  const [topic, setTopic] = useState("");
  const [office, setOffice] = useState("");
  const [text, setText] = useState("");
  const [filedOn, setFiledOn] = useState("");
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const change = (f: () => void) => (f(), setChecked(false));

  const send = async (check: boolean) => {
    const filed = isoDate(filedOn);
    if (!topic || !office.trim() || !text.trim()) return setProblem("Give the topic, the office it was sent to and what was asked.");
    if (filed === null) return setProblem("Filed on: use a real date as DD-MM-YYYY.");
    if (!reason.trim()) return setProblem("Give a reason: it is stored with the request.");
    setProblem(null);
    setBusy(true);
    setError(null);
    try {
      const body = { place_id: place, topic_code: topic, office: office.trim(), text: text.trim(), ...(filed && { filed_on: filed }), reason: reason.trim() };
      const answer = await staff<{ id: string }>("rti-requests", { method: "POST", body, check });
      if (check) setChecked(true);
      else await onFiled(answer.id);
    } catch (e) {
      setChecked(false);
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="File a new RTI request" className="flex flex-col gap-3 rounded-md border-2 border-foreground p-3">
      <p className="font-bold">New RTI request for {placeName}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Labelled id="rti-topic" label="Topic (required)">
          <select id="rti-topic" className={inputClass} value={topic} onChange={(e) => change(() => setTopic(e.target.value))}>
            <option value="">Choose…</option>
            {topics.map((t) => (
              <option key={t.code} value={t.code}>
                {t.label}
              </option>
            ))}
          </select>
        </Labelled>
        <Labelled id="rti-office" label="Sent to (required)" hint="The office, not a person's name.">
          <input id="rti-office" className={inputClass} placeholder="Secretary, Kochi Corporation" value={office} onChange={(e) => change(() => setOffice(e.target.value))} />
        </Labelled>
        <Labelled id="rti-text" label="What was asked (required)">
          <input id="rti-text" className={inputClass} placeholder="The 2025 ward map" value={text} onChange={(e) => change(() => setText(e.target.value))} />
        </Labelled>
        <Labelled id="rti-filed" label="Filed on" hint="Optional: 31-03-2026.">
          <input id="rti-filed" inputMode="numeric" className={inputClass} placeholder={isoToDmy(new Date().toISOString().slice(0, 10))} value={filedOn} onChange={(e) => change(() => setFiledOn(e.target.value))} />
        </Labelled>
        <Labelled id="rti-reason" label="Reason (required)">
          <input id="rti-reason" className={inputClass} placeholder="Ward maps are not published online" value={reason} onChange={(e) => change(() => setReason(e.target.value))} />
        </Labelled>
      </div>
      {problem && (
        <p role="alert" className="text-row-meta text-destructive">
          {problem}
        </p>
      )}
      <ErrorNote error={error} />
      {checked && <p className="text-note">Checked: the server accepts it. Nothing is saved until you file it.</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant={checked ? "outline" : "default"} disabled={busy} onClick={() => void send(true)}>
          {busy && !checked ? "Checking…" : "Check"}
        </Button>
        <Button type="button" disabled={busy || !checked} onClick={() => void send(false)}>
          {busy && checked ? "Filing…" : "File the RTI request"}
        </Button>
        <Button type="button" variant="ghost" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </section>
  );
}
