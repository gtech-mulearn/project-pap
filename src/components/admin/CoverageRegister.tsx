"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui";
import { canEdit, staff } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { codeLabel, kindLabel } from "./catalogue";
import { Badge, ErrorNote, Labelled, Loading, ReasonAction, inputClass, searchRecords, useKinds, useRecordTitle, withAccepted } from "./parts";
import { SearchSelect } from "./SearchSelect";

type Row = {
  dataset_code: string;
  coverage_key: string;
  state: string;
  last_checked_at: string | null;
  rti_request_id: string | null;
  source_id: string | null;
};
/** `place` is `{id, label}` since A32 (a plain ID before), so the page uses the ID the user picked instead. */
type Register = { place: unknown; coverage: Row[] };
type Rti = { id: string; request_reference: string | null; office: unknown; filed_on: string | null; due_on: string | null; state: string; closed_at: string | null };

/** The kinds a coverage entry can be about. */
const PLACE_KINDS = ["constituency", "district", "local_body", "ward"];

/** "RTI 12/2026 to LSGD, filed 01-12-2026, reply due 31-12-2026 · open" (N49: an RTI request as a readable line). */
function rtiLabel(r: Rti): string {
  const office = typeof r.office === "object" && r.office ? ((r.office as Record<string, string>).en ?? "") : String(r.office ?? "");
  const parts = [`RTI${r.request_reference ? ` ${r.request_reference}` : ""}${office ? ` to ${office}` : ""}`];
  if (r.filed_on) parts.push(`filed ${r.filed_on}`);
  if (r.due_on) parts.push(`reply due ${r.due_on}`);
  return `${parts.join(", ")} · ${r.closed_at ? "closed" : codeLabel(r.state)}`;
}

/** The register's states (backend pap/staff/reference.py COVERAGE_STATES). */
const STATES = ["available", "partial", "not_added_yet", "requested", "missing", "later_phase"] as const;

/**
 * The datasets the server accepts (list `coverage_dataset` of the PAP xl sheet template v2).
 * shortcut: no staff endpoint lists them; copied from backend pap/ingest/reference/collection_v2.json. The server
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

const TONE: Record<string, "ok" | "warn" | "muted" | "bad"> = { available: "ok", partial: "warn", requested: "warn", missing: "bad" };

/**
 * The coverage register of one place (§35): what is held for each dataset, which drives the public "Not added yet"
 * and "Requested by RTI" states. GET /staff/v1/coverage?place=; an editor sets a row with PUT /staff/v1/coverage.
 */
export function CoverageRegister({ initialPlace = "" }: { initialPlace?: string }) {
  const me = useMe();
  const kinds = useKinds();
  const [place, setPlace] = useState(initialPlace);
  const placeTitle = useRecordTitle(place || undefined);
  const [register, setRegister] = useState<Register | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<unknown>(null);

  const load = async (id: string) => {
    if (!id.trim()) return;
    setLoading(true);
    setLoadError(null);
    try {
      setRegister(await staff<Register>(`coverage?place=${encodeURIComponent(id.trim())}`));
    } catch (e) {
      setRegister(null);
      setLoadError(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-panel-title font-bold">Coverage register</h1>
        <p className="mt-1 text-note text-muted-foreground">
          What PAP holds for each dataset at a place. Public pages read it to say &ldquo;Not added yet&rdquo; or
          &ldquo;Requested by RTI&rdquo;. An entry also covers the places inside this one, unless they have their own.
        </p>
      </div>
      <div className="flex max-w-xl flex-col gap-2">
        <Labelled id="coverage-place" label="Place" hint="Type 2 or more letters of a seat, district, local body or ward, and pick it.">
          <SearchSelect
            id="coverage-place"
            value={place}
            selectedLabel={placeTitle}
            searchKey={PLACE_KINDS}
            placeholder="Kochi Corporation"
            search={(q) => searchRecords(PLACE_KINDS, q, (c) => kindLabel(kinds.data, c))}
            onChange={(id) => {
              setPlace(id);
              setRegister(null);
              if (id) void load(id);
            }}
          />
        </Labelled>
        <p className="text-row-meta text-muted-foreground">The overview grid of every place and dataset, and periods, wait on the staff API (admin notes A32).</p>
      </div>
      {loading && <Loading label="Loading the register…" />}
      <ErrorNote error={loadError} />
      {register && <RegisterTable register={register} placeName={placeTitle ?? "this place"} />}
      {register && (canEdit(me) ? <SetRow place={place} placeName={placeTitle ?? "this place"} onSaved={() => load(place)} /> : (
        <p className="text-note">Changing the register needs the editor role.</p>
      ))}
    </div>
  );
}

function RegisterTable({ register, placeName }: { register: Register; placeName: string }) {
  if (register.coverage.length === 0) {
    return <p className="text-note">No entry for {placeName} itself. Public pages then use the entry of a place around it, if any.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-note">
        <thead className="text-row-meta text-muted-foreground">
          <tr>
            <th className="py-1 pr-4">Dataset</th>
            <th className="py-1 pr-4">State</th>
            <th className="py-1 pr-4">Last checked</th>
            <th className="py-1 pr-4">Source</th>
          </tr>
        </thead>
        <tbody>
          {register.coverage.map((row) => (
            <tr key={`${row.dataset_code}/${row.coverage_key}`} className="border-t border-border">
              <td className="py-1.5 pr-4">{codeLabel(row.dataset_code)}</td>
              <td className="py-1.5 pr-4">
                <Badge tone={TONE[row.state] ?? "muted"}>{codeLabel(row.state)}</Badge>
              </td>
              <td className="py-1.5 pr-4">{row.last_checked_at?.slice(0, 10) ?? "—"}</td>
              <td className="py-1.5 pr-4 break-all">
                {row.source_id ? (
                  <a className="underline" href={`/admin/record?id=${encodeURIComponent(row.source_id)}`}>
                    View source
                  </a>
                ) : (
                  "—"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One row set in place (PUT /staff/v1/coverage). "Requested" names the RTI request; a check date never moves back. */
function SetRow({ place, placeName, onSaved }: { place: string; placeName: string; onSaved: () => void }) {
  const [dataset, setDataset] = useState(DATASETS[0]);
  const [state, setState] = useState<string>("available");
  const [checkedOn, setCheckedOn] = useState("");
  const [rti, setRti] = useState("");
  const [source, setSource] = useState("");
  const [sourceLabel, setSourceLabel] = useState("");
  const rtis = useQuery({
    queryKey: ["staff", "rti-requests", place],
    enabled: state === "requested",
    queryFn: async () => (await staff<{ requests: Rti[] }>(`rti-requests?place=${encodeURIComponent(place)}`)).requests,
  });
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const needsRti = state === "requested" && !rti;
  const body = (reason: string) => ({
    place_id: place,
    dataset_code: dataset,
    state,
    reason,
    ...(checkedOn && { checked_on: checkedOn }),
    ...(state === "requested" && rti && { rti_request_id: rti }),
    ...(source && { source_id: source }),
  });

  const save = async (reason: string, accept: string[]) => {
    setBusy(true);
    setError(null);
    try {
      await staff("coverage", { method: "PUT", body: withAccepted(body(reason), accept) });
      setSaved(`${codeLabel(dataset)}: ${codeLabel(state)}`);
      setAsking(false);
      onSaved();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="set-coverage" className="flex flex-col gap-3 rounded-md border-2 border-border bg-card p-4">
      <h2 id="set-coverage" className="font-bold">
        Set a dataset&rsquo;s state
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Labelled id="coverage-dataset" label="Dataset (required)">
          <select id="coverage-dataset" className={inputClass} value={dataset} onChange={(e) => setDataset(e.target.value)}>
            {DATASETS.map((code) => (
              <option key={code} value={code}>
                {codeLabel(code)}
              </option>
            ))}
          </select>
        </Labelled>
        <Labelled id="coverage-state" label="State (required)">
          <select id="coverage-state" className={inputClass} value={state} onChange={(e) => setState(e.target.value)}>
            {STATES.map((code) => (
              <option key={code} value={code}>
                {codeLabel(code)}
              </option>
            ))}
          </select>
        </Labelled>
        <Labelled id="coverage-checked" label="Checked on" hint="Today when left empty; never in the future.">
          <input id="coverage-checked" type="date" className={inputClass} value={checkedOn} onChange={(e) => setCheckedOn(e.target.value)} />
        </Labelled>
        <Labelled id="coverage-source" label="Where it comes from" hint="Optional: the source that shows what is held. Type part of its title or link.">
          <SearchSelect
            id="coverage-source"
            value={source}
            selectedLabel={sourceLabel}
            searchKey="source_record"
            search={(q) => searchRecords(["source_record"], q, () => "Source")}
            onChange={(id, o) => {
              setSource(id);
              setSourceLabel(o?.label ?? "");
            }}
          />
        </Labelled>
        {state === "requested" && (
          <Labelled id="coverage-rti" label="RTI request (required for Requested by RTI)" hint={rtis.data?.length === 0 ? "No RTI request is on record for this place." : undefined}>
            <SearchSelect id="coverage-rti" value={rti} onChange={setRti} options={(rtis.data ?? []).map((r) => ({ value: r.id, label: rtiLabel(r) }))} />
          </Labelled>
        )}
      </div>
      {saved && <p className="text-note" role="status">Saved {saved}. Public pages show it within about 7 minutes.</p>}
      {asking ? (
        <ReasonAction
          label="Save to the register"
          busyLabel="Saving…"
          onSubmit={save}
          onPreview={(reason) => staff("coverage", { method: "PUT", body: body(reason), check: true })}
          effect={
            <>
              {placeName}: <strong>{codeLabel(dataset)}</strong> will be set to <strong>{codeLabel(state)}</strong>. It also covers the places inside {placeName} that have no entry of
              their own. Public pages show it within about 7 minutes.
            </>
          }
          error={error}
          busy={busy}
          onCancel={() => setAsking(false)}
        />
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" disabled={needsRti} onClick={() => setAsking(true)}>
            Save to the register
          </Button>
          {needsRti && <span className="text-row-meta text-muted-foreground">Pick the RTI request first: Requested by RTI must name it.</span>}
        </div>
      )}
    </section>
  );
}
