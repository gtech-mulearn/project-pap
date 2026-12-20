"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { canEdit, staff } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { codeLabel } from "./catalogue";
import { Badge, ErrorNote, Labelled, Loading, ReasonAction, inputClass } from "./parts";

type Row = {
  dataset_code: string;
  coverage_key: string;
  state: string;
  last_checked_at: string | null;
  rti_request_id: string | null;
  source_id: string | null;
};
type Register = { place: string; coverage: Row[] };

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
  const [place, setPlace] = useState(initialPlace);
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
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void load(place);
        }}
      >
        <Labelled id="coverage-place" label="Place ID" hint="For example ocd-division/country:in/state:kl/mty:252224">
          <input id="coverage-place" className={`${inputClass} w-[32rem] max-w-full`} value={place} onChange={(e) => setPlace(e.target.value)} />
        </Labelled>
        <Button type="submit" disabled={loading || !place.trim()}>
          {loading ? "Loading…" : "Show register"}
        </Button>
      </form>
      {loading && <Loading label="Loading the register…" />}
      <ErrorNote error={loadError} />
      {register && <RegisterTable register={register} />}
      {register && (canEdit(me) ? <SetRow place={register.place} onSaved={() => load(register.place)} /> : (
        <p className="text-note">Changing the register needs the editor role.</p>
      ))}
    </div>
  );
}

function RegisterTable({ register }: { register: Register }) {
  if (register.coverage.length === 0) {
    return <p className="text-note">No entry for {register.place} itself. Public pages then use the entry of a place around it, if any.</p>;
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
              <td className="py-1.5 pr-4 break-all">{row.source_id ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One row set in place (PUT /staff/v1/coverage). "Requested" names the RTI request; a check date never moves back. */
function SetRow({ place, onSaved }: { place: string; onSaved: () => void }) {
  const [dataset, setDataset] = useState(DATASETS[0]);
  const [state, setState] = useState<string>("available");
  const [checkedOn, setCheckedOn] = useState("");
  const [rti, setRti] = useState("");
  const [source, setSource] = useState("");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const save = async (reason: string) => {
    setBusy(true);
    setError(null);
    try {
      await staff("coverage", {
        method: "PUT",
        body: {
          place_id: place,
          dataset_code: dataset,
          state,
          reason,
          ...(checkedOn && { checked_on: checkedOn }),
          ...(state === "requested" && rti.trim() && { rti_request_id: rti.trim() }),
          ...(source.trim() && { source_id: source.trim() }),
        },
      });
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
        <Labelled id="coverage-source" label="Source ID" hint="Optional: the source record that shows what is held.">
          <input id="coverage-source" className={inputClass} value={source} onChange={(e) => setSource(e.target.value)} />
        </Labelled>
        {state === "requested" && (
          <Labelled id="coverage-rti" label="RTI request ID (required for Requested)">
            <input id="coverage-rti" className={inputClass} value={rti} onChange={(e) => setRti(e.target.value)} />
          </Labelled>
        )}
      </div>
      {saved && <p className="text-note" role="status">Saved {saved}. Public pages show it within about 7 minutes.</p>}
      {asking ? (
        <ReasonAction label="Save" busyLabel="Saving…" onSubmit={save} error={error} busy={busy} onCancel={() => setAsking(false)} />
      ) : (
        <div>
          <Button type="button" onClick={() => setAsking(true)}>
            Save to the register
          </Button>
        </div>
      )}
    </section>
  );
}
