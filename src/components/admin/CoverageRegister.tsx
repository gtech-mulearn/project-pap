"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleHelpIcon, DownloadIcon, MapPinIcon, SearchIcon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { canEdit, isoToDmy, parseValue, staff } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { codeLabel, kindLabel, splitLabel } from "./catalogue";
import { Legend, coverageColour } from "./DashboardCharts";
import { DataTable, WIDE, rowClick } from "./DataTable";
import { ROW_CHOICES, setRows, useMenuState } from "./menuState";
import { Badge, Crumbs, ErrorNote, Labelled, Loading, Pager, Popup, ReasonAction, SelectionBar, inputClass, searchRecords, useKinds, useRecordTitle, withAccepted, type SaveWarning } from "./parts";
import { Picker } from "./Picker";
import { WORKED_OUT, workedText } from "./RecordFinder";
import { useSections } from "./RecordSections";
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
type Inherited = { state?: Coded; inherited_from?: Ref | null; last_checked_on?: string | null } | null;
type Register = { place: Ref; period: Coded; datasets: { dataset: Coded; entries: Entry[]; inherited: Inherited }[] };
type Change = { place: string; label: string; before: Coded; after: Coded };
type Rti = { id: string; request_reference: string | null; office: unknown; filed_on: string | null; due_on: string | null; state: string; closed_at: string | null };

/** The kinds of place that hold other places. */
const CONTAINERS = ["district", "constituency", "local_body"];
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
  if (r.filed_on) parts.push(`filed ${isoToDmy(r.filed_on)}`);
  if (r.due_on) parts.push(`reply due ${isoToDmy(r.due_on)}`);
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
        <span aria-hidden="true" className="mr-1">{iconOf(state?.code)}</span>
        {state?.label ?? "Not recorded"}
      </Badge>
    </span>
  );
}

/** What PAP holds, where the API counts it (a local body's wards, a district's local bodies). */
function holdsText(holds: unknown): string | null {
  if (typeof holds === "number" || typeof holds === "string") return String(holds);
  if (holds && typeof holds === "object" && "count" in holds) {
    const { count, what } = holds as { count: number; what?: string };
    return `${count.toLocaleString("en-IN")} ${what ?? "records"}`;
  }
  return null;
}

/** The filters that live in the address, so Back returns to the same list. */
const FILTERS = ["level", "within", "q", "dataset", "coverage_state", "period"] as const;
const num = (n: number) => n.toLocaleString("en-IN");
const isWard = (id: string) => id.includes("/ward:");

/** How many of a place's datasets are in each state ("" is not recorded). */
export function stateCounts(cells: Record<string, Cell>): { code: string; label: string; count: number }[] {
  const all = Object.values(cells);
  return [...STATES, NOT_RECORDED].flatMap(([code, label]) => {
    const count = all.filter((c) => (c.state?.code ?? "") === code).length;
    return count ? [{ code, label, count }] : [];
  });
}

export type PlaceRow = { code: string; label: string; state: Coded | null; from: string | null; entry: Entry | null; others: Entry[] };
/** One row per dataset of a place: its entry for the chosen period, else the state it takes from a place around it. */
export function placeRows(register: Register): PlaceRow[] {
  return register.datasets.map(({ dataset, entries, inherited }) => {
    const entry = entries.find((e) => e.period.code === register.period.code) ?? null;
    return {
      code: dataset.code ?? "",
      label: dataset.label,
      state: entry?.state ?? inherited?.state ?? null,
      from: !entry && inherited?.state?.code ? (inherited.inherited_from?.label ?? "a place around it") : null,
      entry,
      others: entries.filter((e) => e !== entry),
    };
  });
}

/**
 * The coverage register (§35): what PAP holds for each dataset at each place, which drives the public "Not added yet"
 * and "Requested by RTI" states. The list shows every place (GET /coverage/grid): how far along it is or, with a dataset
 * chosen, that dataset's state. A place opens on its own (GET /coverage?place=). An editor sets one dataset at many
 * places, or many datasets at one place, with PUT /staff/v1/coverage.
 */
export function CoverageRegister({ place }: { place?: string }) {
  const address = useSearchParams();
  if (!place) return <PlaceList />;
  const back = new URLSearchParams(address);
  back.delete("place");
  return <PlaceView key={place} place={place} startPeriod={address.get("period") || "current"} back={`/admin/coverage${back.size ? `?${back}` : ""}`} />;
}

/** What each state means, behind a button (N49). */
function StateGuide() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="back" className="h-10 gap-2 px-4">
          <CircleHelpIcon className="size-4" />
          What the states mean
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" collisionPadding={16} className="w-96 max-w-[calc(100vw-2rem)] rounded-md border-2 border-border bg-card p-5">
        <ul className="flex flex-col gap-3 text-note">
          {[...STATES, NOT_RECORDED].map(([code, label, meaning]) => (
            <li key={label}>
              <StateBadge state={code ? { code, label } : null} />
              <span className="mt-0.5 block text-row-meta text-muted-foreground">{meaning}</span>
            </li>
          ))}
          <li className="border-t-2 border-line pt-3 text-row-meta text-muted-foreground">A lighter state comes from a bigger place around it, because the place has none of its own.</li>
        </ul>
      </PopoverContent>
    </Popover>
  );
}

/** A place's datasets as one bar, a segment per state; the words beside it carry the number that matters. */
function StateBar({ counts }: { counts: ReturnType<typeof stateCounts> }) {
  const words = counts.map((c) => `${c.label}: ${c.count}`).join(", ");
  return (
    <span role="img" aria-label={words} title={words} className="flex h-2.5 w-full min-w-24 gap-0.5 overflow-hidden rounded-full">
      {counts.map((c) => (
        <span key={c.code} style={{ flexGrow: c.count, background: coverageColour(c.code) }} />
      ))}
    </span>
  );
}

function PlaceList() {
  const me = useMe();
  const kinds = useKinds();
  const router = useRouter();
  const address = useSearchParams();
  const get = (key: string) => address.get(key) ?? "";
  const { rows: size } = useMenuState();
  const [typed, setTyped] = useState(get("q"));
  const [more, setMore] = useState(!!get("within"));
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<unknown>(null);
  const [setting, setSetting] = useState<Picked[] | null>(null);
  const dataset = get("dataset");
  const period = get("period") || "current";
  const within = get("within");
  const withinTitle = useRecordTitle(within || undefined);
  /** Ticked places, for the dataset and period they were ticked under. */
  const scope = `${dataset}|${period}`;
  const [ticks, setTicks] = useState<{ scope: string; places: Map<string, string> }>({ scope, places: new Map() });
  const ticked = ticks.scope === scope ? ticks.places : new Map<string, string>();

  const filters = Object.fromEntries(FILTERS.map((k) => [k, get(k)] as const).filter(([, v]) => v));
  const page = Math.max(1, Number(get("page")) || 1);
  const params = new URLSearchParams({ ...filters, page: String(page), page_size: String(size) }).toString();
  const grid = useQuery({
    queryKey: ["staff", "coverage", "grid", params],
    queryFn: () => staff<Grid>(`coverage/grid?${params}`),
    placeholderData: keepPreviousData,
  });
  const data = grid.data;
  const go = (changes: Record<string, string>) => {
    const next = new URLSearchParams(address);
    if (!("page" in changes)) next.delete("page");
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    router.push(`/admin/coverage${next.size ? `?${next}` : ""}`, { scroll: false });
  };
  const open = (id: string) => {
    const next = new URLSearchParams(address);
    next.set("place", id);
    return `/admin/coverage?${next}`;
  };
  const tick = (list: Grid["places"], on: boolean) => {
    const next = new Map(ticked);
    for (const p of list) {
      if (on) next.set(p.id, p.label);
      else next.delete(p.id);
    }
    setTicks({ scope, places: next });
  };

  // The last dataset list seen: with one chosen, the answer names only that one.
  const every = useQuery({
    queryKey: ["staff", "coverage", "datasets"],
    staleTime: Infinity,
    queryFn: () => staff<Grid>("coverage/grid?level=district&page_size=1").then((g) => g.datasets),
  });
  const datasets = datasetList(every.data);
  const datasetName = datasets.find((d) => d.code === dataset)?.label ?? codeLabel(dataset);
  // What the answer on screen shows: while the next one loads, the old rows keep their own columns.
  const single = data?.datasets.length === 1 ? (data.datasets[0].code ?? "") : "";
  const editing = canEdit(me) && !!dataset && single === dataset;
  const counts = dataset && single === dataset ? data?.summary[0]?.counts : undefined;
  const filtered = Object.keys(filters).some((k) => k !== "period");
  const places = data?.places ?? [];
  const tickedHere = places.filter((p) => ticked.has(p.id)).length;

  /** Every page of the list with these filters, as a CSV file made here (the API has no coverage export). */
  const exportCsv = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const all: Grid["places"] = [];
      let first: Grid | null = null;
      for (let n = 1; n <= (first?.pages ?? 1) && n <= 100; n++) {
        const g = await staff<Grid>(`coverage/grid?${new URLSearchParams({ ...filters, page: String(n), page_size: "200" })}`);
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
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Crumbs items={[{ label: "Coverage register" }]} />
          <h1 className="mt-1 text-district-name">Coverage register</h1>
          <p className="text-note text-muted-foreground">What we hold for each place, and what is still missing. Public pages use it to say &ldquo;Not added yet&rdquo;.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StateGuide />
          <Button type="button" variant="outline" size="back" className="h-10 gap-2 px-4" disabled={exporting || !data?.total} onClick={() => void exportCsv()}>
            <DownloadIcon className="size-4" />
            {exporting ? "Making the CSV…" : "Export CSV"}
          </Button>
        </div>
      </div>

      <nav aria-label="Kind of place">
        <ul className="flex flex-wrap gap-2">
          {[["", "All places"] as const, ...LEVELS].map(([code, label]) => (
            <li key={code}>
              <button
                type="button"
                aria-pressed={code === get("level")}
                className={cn("inline-flex h-10 items-center rounded-full border-2 border-border px-4 text-note font-bold whitespace-nowrap", code === get("level") ? "bg-primary text-primary-foreground" : "bg-card hover:bg-accent")}
                onClick={() => go({ level: code })}
              >
                {label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <form role="search" className="relative w-full sm:w-72" onSubmit={(e) => (e.preventDefault(), go({ q: typed.trim() }))}>
            <SearchIcon aria-hidden className="pointer-events-none absolute top-3 left-4 size-4 text-muted-foreground" />
            <input
              type="search"
              aria-label="Search places by name"
              placeholder="Search a place, then Enter"
              className={cn(inputClass, "rounded-full pl-10 text-note focus-visible:-outline-offset-2")}
              value={typed}
              onChange={(e) => {
                setTyped(e.target.value);
                if (!e.target.value && get("q")) go({ q: "" }); // the box's own clear button
              }}
            />
          </form>
          <Picker
            label="Dataset"
            pill
            className="max-w-72"
            value={dataset}
            onChange={(v) => go({ dataset: v })}
            options={[{ value: "", label: "Every dataset" }, ...datasets.map((d) => ({ value: d.code ?? "", label: d.label }))]}
          />
          <Picker
            label="State"
            pill
            value={get("coverage_state")}
            onChange={(v) => go({ coverage_state: v })}
            options={[
              { value: "", label: "Any state" },
              ...[...STATES.map(([value, label]) => ({ value: value as string, label: label as string })), { value: "not_recorded", label: "Not recorded" }].map((o) => ({ ...o, label: counts ? `${o.label} (${num(counts[o.value] ?? 0)})` : o.label })),
            ]}
          />
          {(data?.periods.length ?? 0) > 1 && (
            <Picker label="Period" pill value={period} onChange={(v) => go({ period: v === "current" ? "" : v })} options={data!.periods.map((p) => ({ value: p.code ?? "", label: p.label }))} />
          )}
          <Button type="button" variant="outline" size="back" className="h-10 gap-2 bg-secondary px-4 hover:bg-verify" aria-expanded={more} aria-controls="coverage-more" onClick={() => setMore(!more)}>
            <MapPinIcon className="size-4" />
            Inside a place
          </Button>
          {filtered && (
            <Button type="button" variant="ghost" size="back" className="h-10 px-4" onClick={() => (setTyped(""), setMore(false), router.push("/admin/coverage"))}>
              Clear filters
            </Button>
          )}
        </div>
        <div id="coverage-more" hidden={!more} className="max-w-xl rounded-md border-2 border-border bg-card p-5">
          <Labelled id="coverage-within" label="Only places inside" hint="A district, seat or local body. For example a panchayat, to see its wards.">
            <SearchSelect
              id="coverage-within"
              value={within}
              selectedLabel={withinTitle}
              searchKey={CONTAINERS}
              search={(text) => searchRecords(CONTAINERS, text, (c) => kindLabel(kinds.data, c))}
              onChange={(id) => go({ within: id })}
            />
          </Labelled>
        </div>
      </div>

      <ErrorNote error={exportError} />
      <ErrorNote error={grid.error} />
      {grid.isPending && <Loading label="Loading the places…" />}
      {data && places.length === 0 && <p className="rounded-md border-2 border-border bg-card p-8 text-center text-note">{filtered ? "No place matches these filters." : "No places yet."}</p>}
      {places.length > 0 && data && (
        <>
          {canEdit(me) && !dataset && <p className="text-note text-muted-foreground">Open a place to update it. To update many places at once, choose a dataset first.</p>}
          <DataTable
            busy={grid.isPlaceholderData}
            footer={<Pager page={data.page} size={size} shown={places.length} total={data.total} noun={data.total === 1 ? "place" : "places"} onPage={(n) => go({ page: n > 1 ? String(n) : "" })} sizes={ROW_CHOICES} onSize={setRows} />}
          >
            {single ? (
              <>
                <thead>
                  <tr>
                    {editing && (
                      <th scope="col">
                        <input
                          type="checkbox"
                          aria-label={`Select all ${places.length} on this page`}
                          checked={tickedHere === places.length}
                          ref={(box) => {
                            if (box) box.indeterminate = tickedHere > 0 && tickedHere < places.length;
                          }}
                          onChange={(e) => tick(places, e.target.checked)}
                        />
                      </th>
                    )}
                    <th scope="col">Place</th>
                    <th scope="col">{data.datasets[0].label}</th>
                    <th scope="col" className={WIDE}>
                      Last checked
                    </th>
                    {editing && (
                      <th scope="col" className={WIDE}>
                        <span className="sr-only">Update</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {places.map((p) => {
                    const cell = p.cells[single];
                    const holds = holdsText(cell?.holds);
                    return (
                      <tr key={p.id} data-selected={ticked.has(p.id)} className="cursor-pointer" onClick={rowClick(() => router.push(open(p.id)))}>
                        {editing && (
                          <td>
                            <input type="checkbox" aria-label={`Select ${p.label}`} checked={ticked.has(p.id)} onChange={(e) => tick([p], e.target.checked)} />
                          </td>
                        )}
                        <PlaceName place={p} href={open(p.id)} />
                        <td>
                          <StateBadge state={cell?.state} inherited={cell?.inherited} />
                          <span className="block text-row-meta text-muted-foreground">
                            {cell?.inherited && <span className="block">From {cell.inherited_from?.label ?? "a place around it"}</span>}
                            {holds && <span className="block">We hold {holds}</span>}
                          </span>
                        </td>
                        <td className={cn(WIDE, "whitespace-nowrap text-muted-foreground")}>{cell?.last_checked_on ? isoToDmy(cell.last_checked_on) : "–"}</td>
                        {editing && (
                          <td className={cn(WIDE, "text-right")}>
                            <Button type="button" size="back" className="h-9 px-4" aria-label={`Update ${p.label}`} onClick={() => setSetting([{ dataset, places: [p.id], label: p.label }])}>
                              Update
                            </Button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </>
            ) : (
              <>
                <thead>
                  <tr>
                    <th scope="col">Place</th>
                    <th scope="col" className="w-2/5">
                      Datasets available
                    </th>
                    <th scope="col" className={cn(WIDE, "text-right")}>
                      Asked by RTI
                    </th>
                    <th scope="col" className="text-right">
                      Still to add
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {places.map((p) => {
                    const states = stateCounts(p.cells);
                    const of = (...codes: string[]) => states.filter((s) => codes.includes(s.code)).reduce((n, s) => n + s.count, 0);
                    const toAdd = of("not_added_yet", "");
                    return (
                      <tr key={p.id} className="cursor-pointer" onClick={rowClick(() => router.push(open(p.id)))}>
                        <PlaceName place={p} href={open(p.id)} />
                        <td>
                          <StateBar counts={states} />
                          <span className="mt-1 block text-row-meta text-muted-foreground">
                            {num(of("available"))} of {num(data.datasets.length)}
                            {of("partial") > 0 && `, ${num(of("partial"))} in part`}
                          </span>
                        </td>
                        <td className={cn(WIDE, "text-right tabular-nums", !of("requested") && "text-muted-foreground")}>{num(of("requested"))}</td>
                        <td className="text-right">
                          {toAdd ? <span className="inline-flex min-w-9 justify-center rounded-full bg-verify px-2.5 py-0.5 font-bold tabular-nums">{num(toAdd)}</span> : <span className="text-muted-foreground">0</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </>
            )}
          </DataTable>
          {!single && <Legend items={[...STATES, NOT_RECORDED].map(([code, name]) => ({ name, colour: coverageColour(code) }))} />}
        </>
      )}

      {editing && ticked.size > 0 && (
        <SelectionBar count={ticked.size} max={PLACES_MAX} onClear={() => tick([...ticked.keys()].map((id) => ({ id }) as Grid["places"][number]), false)}>
          <Button
            type="button"
            size="back"
            className="h-9 px-4"
            disabled={ticked.size > PLACES_MAX}
            onClick={() => setSetting([{ dataset, places: [...ticked.keys()], label: ticked.size === 1 ? [...ticked.values()][0] : `${num(ticked.size)} places` }])}
          >
            Update selected
          </Button>
        </SelectionBar>
      )}
      {setting && (
        <SetCoverage runs={setting} title={`Update ${datasetName}`} placeName={setting[0].label} nameOf={() => datasetName} period={period} onClose={() => setSetting(null)} onSaved={() => (setSetting(null), setTicks({ scope, places: new Map() }))} />
      )}
    </section>
  );
}

function PlaceName({ place, href }: { place: Grid["places"][number]; href: string }) {
  return (
    <th scope="row">
      <Link href={href} className="font-bold break-words underline-offset-4 hover:underline">
        {place.label}
      </Link>
      <span className="block text-row-meta text-muted-foreground">{place.level.label}</span>
    </th>
  );
}

function PlaceView({ place, startPeriod, back }: { place: string; startPeriod: string; back: string }) {
  const me = useMe();
  const placeTitle = useRecordTitle(place);
  const { rows: size } = useMenuState();
  const [period, setPeriod] = useState(startPeriod);
  const [state, setState] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [setting, setSetting] = useState<string[] | null>(null);
  const register = useQuery({
    queryKey: ["staff", "coverage", "place", place, period],
    queryFn: () => staff<Register>(`coverage?place=${encodeURIComponent(place)}&period=${encodeURIComponent(period)}`),
    placeholderData: keepPreviousData,
  });
  const name = register.data?.place?.label ?? placeTitle ?? "This place";
  const rows = register.data ? placeRows(register.data) : [];
  const codeOf = (r: PlaceRow) => r.state?.code ?? "";
  const tabs = [...STATES, NOT_RECORDED].map(([code, label]) => ({ code: code as string, label: label as string, count: rows.filter((r) => codeOf(r) === code).length })).filter((t) => t.count || t.code === state);
  const matching = state === null ? rows : rows.filter((r) => codeOf(r) === state);
  const pages = Math.max(1, Math.ceil(matching.length / size));
  const at = Math.min(page, pages);
  const shown = matching.slice((at - 1) * size, at * size);
  const editor = canEdit(me);
  const tickedHere = shown.filter((r) => ticked.has(r.code)).length;
  const tick = (codes: string[], on: boolean) => {
    const next = new Set(ticked);
    for (const c of codes) {
      if (on) next.add(c);
      else next.delete(c);
    }
    setTicked(next);
  };
  const nameOf = (code: string) => rows.find((r) => r.code === code)?.label ?? codeLabel(code);
  const periods = new Map([["current", "Current"], [period, register.data?.period.code === period ? register.data.period.label : period], ...rows.flatMap((r) => [...(r.entry ? [r.entry] : []), ...r.others].map((e) => [e.period.code ?? "current", e.period.label] as [string, string]))] as [string, string][]);

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Crumbs items={[{ label: "Coverage register", href: back }, { label: name }]} />
          <h1 className="mt-1 text-district-name">{name}</h1>
          <PlaceFacts place={place} />
        </div>
        <div className="flex flex-wrap gap-2">
          {periods.size > 1 && <Picker label="Period" pill value={period} onChange={(v) => (setPeriod(v), setTicked(new Set()), setPage(1))} options={[...periods].map(([value, label]) => ({ value, label }))} />}
          <StateGuide />
          <Button asChild variant="outline" size="back" className="h-10 px-4">
            <Link href={`/admin/record?id=${encodeURIComponent(place)}`}>Open its record</Link>
          </Button>
        </div>
      </div>
      <ErrorNote error={register.error} />
      {register.isPending && <Loading label="Loading the register…" />}
      {register.data && rows.length === 0 && <p className="rounded-md border-2 border-border bg-card p-8 text-center text-note">The register has no datasets yet.</p>}
      {rows.length > 0 && (
        <>
          <div role="group" aria-label="State" className="flex flex-wrap gap-2">
            {[{ code: null, label: "All", count: rows.length }, ...tabs].map((t) => (
              <button
                key={t.code ?? "all"}
                type="button"
                aria-pressed={t.code === state}
                className={cn("inline-flex h-10 items-center gap-2 rounded-full border-2 border-border px-4 text-note font-bold whitespace-nowrap", t.code === state ? "bg-primary text-primary-foreground" : "bg-card hover:bg-accent")}
                onClick={() => (setState(t.code), setPage(1))}
              >
                {t.label}
                <span className={cn("font-normal tabular-nums", t.code !== state && "text-muted-foreground")}>{t.count}</span>
              </button>
            ))}
          </div>
          {shown.length === 0 && <p className="rounded-md border-2 border-border bg-card p-8 text-center text-note">No dataset is in this state now.</p>}
          {shown.length > 0 && (
            <DataTable
              busy={register.isPlaceholderData}
              footer={<Pager page={at} size={size} shown={shown.length} total={matching.length} noun={matching.length === 1 ? "dataset" : "datasets"} onPage={setPage} sizes={ROW_CHOICES} onSize={setRows} />}
            >
              <thead>
                <tr>
                  {editor && (
                    <th scope="col">
                      <input
                        type="checkbox"
                        aria-label={`Select all ${shown.length} on this page`}
                        checked={tickedHere === shown.length}
                        ref={(box) => {
                          if (box) box.indeterminate = tickedHere > 0 && tickedHere < shown.length;
                        }}
                        onChange={(e) => tick(shown.map((r) => r.code), e.target.checked)}
                      />
                    </th>
                  )}
                  <th scope="col">Dataset</th>
                  <th scope="col">State</th>
                  <th scope="col" className={WIDE}>
                    Based on
                  </th>
                  <th scope="col" className={WIDE}>
                    Last checked
                  </th>
                  {editor && (
                    <th scope="col">
                      <span className="sr-only">Update</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.code} data-selected={ticked.has(r.code)}>
                    {editor && (
                      <td>
                        <input type="checkbox" aria-label={`Select ${r.label}`} checked={ticked.has(r.code)} onChange={(e) => tick([r.code], e.target.checked)} />
                      </td>
                    )}
                    <th scope="row">
                      <span className="font-bold">{r.label}</span>
                      {r.others.length > 0 && <span className="block text-row-meta text-muted-foreground">Also {r.others.map((e) => `${e.period.label}: ${e.state.label}`).join(", ")}</span>}
                    </th>
                    <td>
                      <StateBadge state={r.state} inherited={!!r.from} />
                      {r.from && <span className="block text-row-meta text-muted-foreground">From {r.from}</span>}
                    </td>
                    <td className={WIDE}>
                      <span className="flex flex-col items-start gap-1">
                        {r.entry?.source && (
                          <Link className="break-words underline underline-offset-4" href={`/admin/record?id=${encodeURIComponent(r.entry.source.id)}`}>
                            {r.entry.source.label}
                          </Link>
                        )}
                        {r.entry?.rti_request && (
                          <Link className="break-words underline underline-offset-4" href={`/admin/record?id=${encodeURIComponent(r.entry.rti_request.id)}`}>
                            RTI: {r.entry.rti_request.label}
                            {r.entry.rti_request.closed && " (closed)"}
                          </Link>
                        )}
                        {!r.entry?.source && !r.entry?.rti_request && <span className="text-muted-foreground">–</span>}
                      </span>
                    </td>
                    <td className={cn(WIDE, "whitespace-nowrap text-muted-foreground")}>{r.entry?.last_checked_on ? isoToDmy(r.entry.last_checked_on) : "–"}</td>
                    {editor && (
                      <td className="text-right">
                        <Button type="button" size="back" className="h-9 px-4" aria-label={`Update ${r.label}`} onClick={() => setSetting([r.code])}>
                          Update
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
          {!editor && <p className="text-row-meta text-muted-foreground">Changing the register is for editors and admins.</p>}
        </>
      )}
      {editor && ticked.size > 0 && (
        <SelectionBar count={ticked.size} onClear={() => setTicked(new Set())}>
          <Button type="button" size="back" className="h-9 px-4" onClick={() => setSetting([...ticked])}>
            Update selected
          </Button>
        </SelectionBar>
      )}
      {setting && (
        <SetCoverage
          runs={setting.map((code) => ({ dataset: code, places: [place], label: name }))}
          title={setting.length === 1 ? `Update ${nameOf(setting[0])}` : `Update ${setting.length} datasets`}
          placeName={name}
          nameOf={nameOf}
          period={period}
          onClose={() => setSetting(null)}
          onSaved={() => (setSetting(null), setTicked(new Set()))}
        />
      )}
    </section>
  );
}

/** The place's kind and what the server works out for it: its district, wards, seats (N49). */
function PlaceFacts({ place }: { place: string }) {
  const kinds = useKinds();
  const row = useSections(place).data?.record;
  if (!row) return null;
  const kind = String(row.kind ?? "");
  const facts = (WORKED_OUT[kind] ?? []).flatMap((c) => {
    const v = row[c.key];
    if (v === undefined || v === null) return [];
    return [`${c.title}: ${c.text && typeof v === "object" ? c.text(v as Record<string, unknown>) : workedText(v)}`];
  });
  return <p className="text-note text-muted-foreground">{[splitLabel(kindLabel(kinds.data, kind)).name, ...facts].join(" · ")}</p>;
}

/** One PUT: a dataset at its places. */
type Picked = { dataset: string; places: string[]; label: string };
/** The most places one PUT takes. */
const PLACES_MAX = 500;

/**
 * Sets one state for one period, in a pop-up: one dataset at many places, or many datasets at one place (a PUT each).
 * "Requested by RTI" names the RTI request; a check date never moves back.
 */
function SetCoverage({ runs, title, placeName, nameOf, period: startPeriod, onClose, onSaved }: { runs: Picked[]; title: string; placeName: string; nameOf: (code: string) => string; period: string; onClose: () => void; onSaved: () => void }) {
  const client = useQueryClient();
  const places = [...new Set(runs.flatMap((r) => r.places))];
  const one = places.length === 1;
  const [state, setState] = useState("");
  const stateName = STATES.find(([code]) => code === state)?.[1] ?? "";
  const [filing, setFiling] = useState(false);
  const [period, setPeriod] = useState(startPeriod);
  const [inside, setInside] = useState(false);
  const [checkedOn, setCheckedOn] = useState("");
  const [rti, setRti] = useState("");
  const [source, setSource] = useState("");
  const [sourceLabel, setSourceLabel] = useState("");
  const rtis = useQuery({
    queryKey: ["staff", "rti-requests", one ? places[0] : ""],
    enabled: state === "requested",
    // Many places: the whole RTI register, as a request may cover a place around them.
    queryFn: async () => (await staff<{ requests: Rti[] }>(one ? `rti-requests?place=${encodeURIComponent(places[0])}` : "rti-requests")).requests,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [changes, setChanges] = useState<Change[]>([]);

  const checked = isoDate(checkedOn);
  const waitingFor = !state ? "Choose a state to go on." : state === "requested" && !rti ? "Pick the RTI request to go on." : checked === null ? "Correct the date to go on." : filing ? "File the RTI request, or cancel it, to go on." : null;
  const body = (reason: string, run: Picked) => ({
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

  /** Each dataset's PUT in turn; the answers' changes and warnings together. */
  const put = async (reason: string, check: boolean, accept: string[] = []) => {
    const all: Change[] = [];
    const warnings = new Map<string, SaveWarning>();
    for (const run of runs) {
      const answer = await staff<{ changes?: Change[]; warnings?: SaveWarning[] }>("coverage", { method: "PUT", body: check ? body(reason, run) : withAccepted(body(reason, run), accept), check });
      all.push(...(answer.changes ?? []).map((c) => (runs.length > 1 ? { ...c, label: `${nameOf(run.dataset)}, ${c.label}` } : c)));
      for (const w of answer.warnings ?? []) {
        const message = runs.length > 1 ? `${nameOf(run.dataset)}: ${w.message}` : w.message;
        warnings.set(message, { ...w, message });
      }
    }
    return { changes: all, warnings: [...warnings.values()] };
  };

  const save = async (reason: string, accept: string[]) => {
    setBusy(true);
    setError(null);
    try {
      const n = (await put(reason, false, accept)).changes.length;
      toast.success(`Saved: ${stateName}${n > 1 ? `, ${num(n)} entries` : ""}. Public pages show it within about 7 minutes.`);
      onSaved();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
      // Also after a refusal: with many datasets, the ones before it are saved.
      await client.invalidateQueries({ queryKey: ["staff", "coverage"] });
    }
  };

  return (
    <Popup title={title} description={runs.length > 1 ? `${placeName}: ${runs.map((r) => nameOf(r.dataset)).join(", ")}` : placeName} busy={busy} onClose={onClose}>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-row-title font-bold">What is its state?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {STATES.map(([code, label, meaning]) => (
            <label key={code} className={cn("flex cursor-pointer items-start gap-3 rounded-md border-2 p-3 text-note hover:bg-background", state === code ? "border-foreground bg-secondary" : "border-border")}>
              <input type="radio" name="coverage-state" className="mt-0.5 size-4 shrink-0 accent-foreground" checked={state === code} onChange={() => (setState(code), setFiling(false))} />
              <span>
                <span className="block font-bold">{label}</span>
                <span className="text-row-meta text-muted-foreground">{meaning}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {state === "requested" && (
        <div className="flex flex-col gap-3">
          <Labelled id="coverage-rti" label="RTI request (required)" hint={rtis.data?.length === 0 ? "No RTI request is on record." : undefined}>
            <SearchSelect id="coverage-rti" value={rti} onChange={setRti} options={(rtis.data ?? []).map((r) => ({ value: r.id, label: rtiLabel(r) }))} />
          </Labelled>
          <ErrorNote error={rtis.error} />
          {one && !filing && (
            <Button type="button" variant="outline" size="back" className="h-10 self-start px-4" onClick={() => setFiling(true)}>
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
      {!places.every(isWard) && (
        <label className="flex items-start gap-3 text-note">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-foreground" checked={inside} onChange={(e) => setInside(e.target.checked)} />
          <span>Also set the places inside {one ? "it" : "them"}, such as a local body&rsquo;s wards.</span>
        </label>
      )}
      <details className="text-note">
        <summary className="cursor-pointer font-bold">More: source, date checked, period</summary>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Labelled id="coverage-source" label="Source" hint="Optional: what shows it. Type part of its title or link.">
              <SearchSelect
                id="coverage-source"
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
          </div>
          <Labelled id="coverage-checked" label="Checked on" hint="Today when left empty. For example 31-03-2026." error={checked === null ? "Use a real date as DD-MM-YYYY." : undefined}>
            <input id="coverage-checked" inputMode="numeric" className={inputClass} placeholder="31-03-2026" value={checkedOn} onChange={(e) => setCheckedOn(e.target.value)} />
          </Labelled>
          <Labelled id="coverage-period" label="Period" hint="current, a year such as 2026, or a term such as 2025-30.">
            <input id="coverage-period" className={inputClass} value={period} onChange={(e) => setPeriod(e.target.value)} />
          </Labelled>
        </div>
      </details>
      {waitingFor ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" size="back" className="h-10 px-5" onClick={onClose}>
            Cancel
          </Button>
          <span className="text-row-meta text-muted-foreground">{waitingFor}</span>
        </div>
      ) : (
        <ReasonAction
          // A changed choice starts the preview again.
          key={JSON.stringify(body("", runs[0]))}
          label="Save to the register"
          busyLabel="Saving…"
          onSubmit={(reason, accept) => void save(reason, accept)}
          onPreview={async (reason) => {
            const answer = await put(reason, true);
            setChanges(answer.changes);
            return answer;
          }}
          effect={
            <>
              <p>
                The state becomes <strong>{stateName}</strong>
                {(period.trim() || "current") !== "current" && ` for ${period.trim()}`}.{!inside && !places.every(isWard) && " Places inside with no state of their own take it too."}
              </p>
              {changes.length > 0 && (
                <ul aria-label="Changes" className="mt-2 max-h-48 overflow-y-auto">
                  {changes.map((c, i) => (
                    <li key={i}>
                      {c.label}: <del className="text-muted-foreground">{c.before.label}</del> → <strong>{c.after.label}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </>
          }
          error={error}
          busy={busy}
          onCancel={onClose}
        />
      )}
    </Popup>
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
          <Picker id="rti-topic" value={topic} onChange={(v) => change(() => setTopic(v))} options={topics.map((t) => ({ value: t.code, label: t.label }))} />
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
