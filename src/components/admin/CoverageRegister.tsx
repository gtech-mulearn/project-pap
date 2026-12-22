"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui";
import { canEdit, staff } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { codeLabel, kindLabel } from "./catalogue";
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

/** The register's states and their words (API reference §35, Coverage). */
const STATES = [
  ["available", "Available"],
  ["partial", "Partly available"],
  ["missing", "Missing"],
  ["requested", "Requested by RTI"],
  ["not_added_yet", "Not added yet"],
  ["later_phase", "Later phase"],
] as const;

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

function StateBadge({ state }: { state: Coded | null | undefined }) {
  return <Badge tone={TONE[state?.code ?? ""] ?? "muted"}>{state?.label ?? "Not recorded"}</Badge>;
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
        onOpen={(id) => {
          setPlace(id);
          placeHeading.current?.focus();
          placeHeading.current?.scrollIntoView({ block: "start" });
        }}
      />
      <PlaceView place={place} setPlace={setPlace} period={period} headingRef={placeHeading} />
    </div>
  );
}

function CoverageGrid({ period, setPeriod, onOpen }: { period: string; setPeriod: (p: string) => void; onOpen: (id: string) => void }) {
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
  /** Picked places, ID → name, kept across pages and filters. */
  const [picked, setPicked] = useState<Record<string, string>>({});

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
  const pickedIds = Object.keys(picked);
  const allOnPage = !!data?.places.length && data.places.every((p) => picked[p.id]);
  const stateWords = (code: string) => data?.states.find((s) => s.code === code)?.label ?? codeLabel(code);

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
      {grid.isPending && <Loading label="Loading the places…" />}
      <ErrorNote error={grid.error} />
      {data && data.places.length === 0 && <p className="text-note">No place matches these filters.</p>}
      {data && data.places.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-note">
            <caption className="sr-only">
              Coverage of each place for the period {data.period.label}. Places down the side, datasets across the top.
            </caption>
            <thead className="text-row-meta text-muted-foreground">
              <tr>
                <th scope="col" className="py-1 pr-2">
                  <input
                    type="checkbox"
                    aria-label="Pick every place on this page"
                    checked={allOnPage}
                    onChange={(e) =>
                      setPicked((was) => {
                        const next = { ...was };
                        for (const p of data.places) if (e.target.checked) next[p.id] = p.label;
                        else delete next[p.id];
                        return next;
                      })
                    }
                  />
                </th>
                <th scope="col" className="py-1 pr-4">
                  Place
                </th>
                {data.datasets.map((d) => (
                  <th key={d.code} scope="col" className="min-w-32 py-1 pr-4">
                    {d.label}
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
                      aria-label={`Pick ${p.label}`}
                      checked={!!picked[p.id]}
                      onChange={(e) =>
                        setPicked((was) => {
                          const next = { ...was };
                          if (e.target.checked) next[p.id] = p.label;
                          else delete next[p.id];
                          return next;
                        })
                      }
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
                      <td key={d.code} className="py-1.5 pr-4">
                        <StateBadge state={cell?.state} />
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
      {pickedIds.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3 text-note" role="status">
            <span>
              {pickedIds.length} {pickedIds.length === 1 ? "place" : "places"} picked{pickedIds.length > 500 ? ": at most 500 can be set at once." : "."}
            </span>
            <Button type="button" variant="outline" onClick={() => setPicked({})}>
              Clear the picks
            </Button>
          </div>
          {canEdit(me) ? (
            pickedIds.length <= 500 && (
              <SetCoverage
                places={pickedIds}
                placeName={pickedIds.length === 1 ? picked[pickedIds[0]] : `${pickedIds.length} places`}
                datasets={datasetList(dataset ? undefined : data?.datasets)}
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
  period,
  headingRef,
}: {
  place: string;
  setPlace: (id: string) => void;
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
      {register.isFetching && !register.data && <Loading label="Loading the register…" />}
      <ErrorNote error={register.error} />
      {register.data && <RegisterTable register={register.data} placeName={name} />}
      {register.data &&
        (canEdit(me) ? (
          <SetCoverage
            key={place}
            places={[place]}
            placeName={name}
            datasets={datasetList(register.data.datasets.map((d) => d.dataset))}
            periods={[]}
            period={period}
          />
        ) : (
          <p className="text-note">Changing the register needs the editor role.</p>
        ))}
    </section>
  );
}

function RegisterTable({ register, placeName }: { register: Register; placeName: string }) {
  if (register.datasets.length === 0) {
    return <p className="text-note">No entry for {placeName} yet, and none from a place around it.</p>;
  }
  return (
    <div className="overflow-x-auto">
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
              <tr key={dataset.code} className="border-t border-border">
                <th scope="row" className="py-1.5 pr-4 font-normal">{dataset.label}</th>
                <td className="py-1.5 pr-4">{register.period.label}</td>
                <td className="py-1.5 pr-4" colSpan={4}>
                  <StateBadge state={inherited?.state} />
                  {inherited && <span className="ml-2 text-row-meta text-muted-foreground">From {inherited.inherited_from?.label ?? "a place around it"}</span>}
                </td>
              </tr>
            ) : (
              entries.map((e, i) => (
                <tr key={`${dataset.code}/${e.period.code}`} className="border-t border-border">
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
  places,
  placeName,
  datasets,
  periods,
  period: startPeriod,
}: {
  places: string[];
  placeName: string;
  datasets: Coded[];
  periods: Coded[];
  period: string;
}) {
  const client = useQueryClient();
  const [picked, setDataset] = useState(datasets[0]?.code ?? "");
  const dataset = datasets.some((d) => d.code === picked) ? picked : (datasets[0]?.code ?? "");
  const datasetName = datasets.find((d) => d.code === dataset)?.label ?? codeLabel(dataset);
  const [state, setState] = useState<string>("available");
  const stateName = STATES.find(([code]) => code === state)?.[1] ?? codeLabel(state);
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
  const body = (reason: string) => ({
    ...(one ? { place_id: places[0] } : { places }),
    dataset_code: dataset,
    state,
    period: period.trim() || "current",
    reason,
    ...(inside && { include_inside: true }),
    ...(checkedOn && { checked_on: checkedOn }),
    ...(state === "requested" && rti && { rti_request_id: rti }),
    ...(source && { source_id: source }),
  });

  const save = async (reason: string, accept: string[]) => {
    setBusy(true);
    setError(null);
    try {
      const answer = await staff<{ changes?: Change[] }>("coverage", { method: "PUT", body: withAccepted(body(reason), accept) });
      const n = answer.changes?.length ?? places.length;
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
        Set a dataset&rsquo;s state at {placeName}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Labelled id={id("dataset")} label="Dataset (required)">
          <select id={id("dataset")} className={inputClass} value={dataset} onChange={(e) => setDataset(e.target.value)}>
            {datasets.map((d) => (
              <option key={d.code} value={d.code ?? ""}>
                {d.label}
              </option>
            ))}
          </select>
        </Labelled>
        <Labelled id={id("state")} label="State (required)">
          <select id={id("state")} className={inputClass} value={state} onChange={(e) => setState(e.target.value)}>
            {STATES.map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </Labelled>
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
        <Labelled id={id("checked")} label="Checked on" hint="Today when left empty; never in the future.">
          <input id={id("checked")} type="date" className={inputClass} value={checkedOn} onChange={(e) => setCheckedOn(e.target.value)} />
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
          <Labelled id={id("rti")} label="RTI request (required for Requested by RTI)" hint={rtis.data?.length === 0 ? "No RTI request is on record." : undefined}>
            <SearchSelect id={id("rti")} value={rti} onChange={setRti} options={(rtis.data ?? []).map((r) => ({ value: r.id, label: rtiLabel(r) }))} />
          </Labelled>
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
            const answer = await staff<{ changes?: Change[] }>("coverage", { method: "PUT", body: body(reason), check: true });
            setChanges(answer.changes ?? []);
            return answer;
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
          <Button type="button" disabled={needsRti || !dataset} onClick={() => setAsking(true)}>
            Save to the register
          </Button>
          {needsRti && <span className="text-row-meta text-muted-foreground">Pick the RTI request first: Requested by RTI must name it.</span>}
        </div>
      )}
    </section>
  );
}
