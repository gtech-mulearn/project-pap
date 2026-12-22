"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui";
import { canEdit, canVerify, formText, staff } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { Badge, Crumbs, ErrorNote, Labelled, Loading, inputClass, kindCrumbs } from "./parts";

type Ref = { id: string; label: string | null };
type Counts = { verified: number; not_verified: number };
type Completeness = { filled: number; counted: number; missing: { item: string; label: string }[] };
type Person = Ref & {
  published: boolean;
  withdrawn: boolean;
  merged_into: string | null;
  malayalam_name_missing: boolean;
  completeness: Completeness;
  family_verification: Counts;
  counts?: { profile_links: number; office_terms: number; candidacies: number };
};
type Table = { rows: Person[]; total: number; page: number; pages: number };
type Row = Ref & { withdrawn?: boolean; verification?: Counts };
type Detail = {
  published: boolean;
  redirected_from?: string;
  completeness: Completeness;
  record: Row & { merged_into: string | null };
  sections: { kind: string; label: string; via: string; count: number; rows: Row[] }[];
  affidavits: Row[];
  external_ids: { id: string; system_label: string; scope: string | null; key: string; retired: boolean }[];
  merges: { merged_into: Ref | null; merged_from: Ref[] };
  verification: Counts & {
    waiting: { claim_id: string; record: string; record_label: string | null; kind: string; field_label: string; value: unknown; value_label: string | null }[];
  };
};

export type PeopleFilters = { q: string; page: number; sort: string; published: "" | "true" | "false"; complete: "" | "true" | "false"; missingMl: boolean; needsChecking: boolean };

const PAGE_SIZE = 50;
const recordHref = (id: string) => `/admin/record?id=${encodeURIComponent(id)}`;
const personHref = (id: string) => `/admin/people?id=${encodeURIComponent(id)}`;

/** The query of GET /staff/v1/people: only the filters that are set. */
export function peopleParams(f: PeopleFilters): URLSearchParams {
  const p = new URLSearchParams({ page: String(f.page), page_size: String(PAGE_SIZE) });
  if (f.q.trim()) p.set("q", f.q.trim());
  if (f.sort) p.set("sort", f.sort);
  if (f.published) p.set("published", f.published);
  if (f.complete) p.set("complete", f.complete);
  if (f.missingMl) p.set("missing", "name_ml");
  if (f.needsChecking) p.set("needs_checking", "true");
  return p;
}

/** A bar with its numbers in words, e.g. "5 of 7". */
function Meter({ label, value, max, text }: { label: string; value: number; max: number; text: string }) {
  return (
    <div className="flex min-w-28 flex-col gap-0.5">
      <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-valuetext={text} className="h-2 w-full overflow-hidden rounded-full border border-border bg-background">
        <div className="h-full bg-foreground" style={{ width: `${max ? (100 * value) / max : 0}%` }} />
      </div>
      <span className="text-row-meta text-muted-foreground">{text}</span>
    </div>
  );
}

const verifiedMeter = (c: Counts, label: string) => {
  const all = c.verified + c.not_verified;
  return <Meter label={label} value={c.verified} max={all} text={all ? `${c.verified} of ${all} verified` : "No values"} />;
};

/** The People page (A1, A4, A7–A9): every person, published or not, or one person when `id` is given. */
export function PeopleList({ id }: { id?: string }) {
  return id ? <PersonDetail id={id} /> : <PeopleTable />;
}

function PeopleTable() {
  const me = useMe();
  const [text, setText] = useState("");
  const [f, setF] = useState<PeopleFilters>({ q: "", page: 1, sort: "", published: "", complete: "", missingMl: false, needsChecking: false });
  const set = (patch: Partial<PeopleFilters>) => setF({ ...f, page: 1, ...patch });
  const params = peopleParams(f);
  const table = useQuery({
    queryKey: ["staff", "people", params.toString()],
    placeholderData: keepPreviousData,
    queryFn: () => staff<Table>(`people?${params}`),
  });

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Crumbs items={kindCrumbs(undefined, "person")} />
          <h1 className="text-section-title font-bold">People</h1>
          <p className="text-note text-muted-foreground">Every person, published or not, with how complete their record is and how much is verified.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canVerify(me) && (
            <Link href="/admin/queue?kind=person" className={buttonVariants({ variant: "outline" })}>
              To verify
            </Link>
          )}
          {canEdit(me) && (
            <Link href="/admin/new?kind=person" className={buttonVariants()}>
              + Add person
            </Link>
          )}
        </div>
      </div>

      <form
        className="flex flex-col gap-3 rounded-md border-2 border-border bg-card p-4"
        noValidate
        onSubmit={(e) => (e.preventDefault(), set({ q: text }))}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Labelled id="people-q" label="Search people" hint="Any words of the name, in English or Malayalam. Leave it empty to list everyone.">
              <input id="people-q" type="search" className={inputClass} value={text} onChange={(e) => setText(e.target.value)} />
            </Labelled>
          </div>
          <Button type="submit" className="sm:mb-7">
            Search
          </Button>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-48">
            <Labelled id="people-published" label="Public page">
              <select id="people-published" className={inputClass} value={f.published} onChange={(e) => set({ published: e.target.value as PeopleFilters["published"] })}>
                <option value="">Any</option>
                <option value="true">Published</option>
                <option value="false">Not published</option>
              </select>
            </Labelled>
          </div>
          <div className="w-48">
            <Labelled id="people-complete" label="Completeness">
              <select id="people-complete" className={inputClass} value={f.complete} onChange={(e) => set({ complete: e.target.value as PeopleFilters["complete"] })}>
                <option value="">Any</option>
                <option value="true">All 7 filled</option>
                <option value="false">Something missing</option>
              </select>
            </Labelled>
          </div>
          <div className="w-56">
            <Labelled id="people-sort" label="Order">
              <select id="people-sort" className={inputClass} value={f.sort} onChange={(e) => set({ sort: e.target.value })}>
                <option value="">Default</option>
                <option value="label">Name A–Z</option>
                <option value="completeness">Least complete first</option>
                <option value="-completeness">Most complete first</option>
                <option value="family_verification">Fewest values showing ? first</option>
                <option value="-family_verification">Most values showing ? first</option>
              </select>
            </Labelled>
          </div>
          <label className="flex items-center gap-2 pb-2 text-note">
            <input type="checkbox" checked={f.missingMl} onChange={(e) => set({ missingMl: e.target.checked })} />
            No Malayalam name
          </label>
          <label className="flex items-center gap-2 pb-2 text-note">
            <input type="checkbox" checked={f.needsChecking} onChange={(e) => set({ needsChecking: e.target.checked })} />
            Values waiting for a checker
          </label>
        </div>
      </form>

      <ErrorNote error={table.error} />
      {table.isPending && <Loading />}
      {table.data && table.data.rows.length === 0 && <p className="text-note">No people to show.</p>}
      {table.data && table.data.rows.length > 0 && (
        <div className="flex flex-col gap-2">
          <p role="status" className="text-row-meta text-muted-foreground">
            {table.data.total} {table.data.total === 1 ? "person" : "people"}
            {table.isFetching && " · Loading…"}
          </p>
          <div className="relative overflow-x-auto rounded-md border-2 border-border bg-card">
            <table className="w-full text-left text-note">
              <thead className="border-b-2 border-border">
                <tr>
                  <th scope="col" className="p-2">Name</th>
                  <th scope="col" className="p-2">Complete</th>
                  <th scope="col" className="p-2">Verified</th>
                  <th scope="col" className="p-2">Links · terms · candidacies</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-border">
                {table.data.rows.map((p) => (
                  <tr key={p.id} className="align-top hover:bg-accent">
                    <th scope="row" className="p-2 font-normal">
                      <Link href={personHref(p.id)} className="font-bold underline-offset-4 hover:underline">
                        {p.label || p.id}
                      </Link>
                      <span className="mt-1 flex flex-wrap gap-1">
                        {!p.published && <Badge tone="muted">Not published</Badge>}
                        {p.withdrawn && <Badge tone="bad">Withdrawn</Badge>}
                        {p.merged_into && <Badge tone="muted">Merged</Badge>}
                        {p.malayalam_name_missing && <Badge tone="warn">No Malayalam name</Badge>}
                      </span>
                    </th>
                    <td className="p-2">
                      <Meter label="Completeness" value={p.completeness.filled} max={p.completeness.counted} text={`${p.completeness.filled} of ${p.completeness.counted}`} />
                      {p.completeness.missing.length > 0 && (
                        <span className="block text-row-meta text-muted-foreground">Missing: {p.completeness.missing.map((m) => m.label).join(", ")}</span>
                      )}
                    </td>
                    <td className="p-2">{verifiedMeter(p.family_verification, "Verified values")}</td>
                    <td className="p-2 whitespace-nowrap">{p.counts ? `${p.counts.profile_links} · ${p.counts.office_terms} · ${p.counts.candidacies}` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {table.data.pages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between gap-2">
              <Button type="button" variant="outline" disabled={f.page <= 1} onClick={() => setF({ ...f, page: f.page - 1 })}>
                Previous
              </Button>
              <span className="text-row-meta text-muted-foreground">
                Page {table.data.page} of {table.data.pages}
              </span>
              <Button type="button" variant="outline" disabled={f.page >= table.data.pages} onClick={() => setF({ ...f, page: f.page + 1 })}>
                Next
              </Button>
            </nav>
          )}
        </div>
      )}
    </section>
  );
}

function RecordLink({ r }: { r: Row }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Link className="underline" href={recordHref(r.id)}>
        {r.label || r.id}
      </Link>
      {r.withdrawn && <Badge tone="bad">Withdrawn</Badge>}
      {!!r.verification?.not_verified && <Badge tone="warn">? {r.verification.not_verified} to check</Badge>}
    </span>
  );
}

/** One person (GET /staff/v1/people/{id}): sections, affidavits, official IDs, merges and the values still showing ?. */
const usePerson = (id: string) =>
  useQuery({
    queryKey: ["staff", "people", "one", id],
    queryFn: () => staff<Detail>(`people/${encodeURIComponent(id)}`),
  });

/** A person's completeness and verified bars (N10). */
function Bars({ d }: { d: Detail }) {
  return (
    <div className="flex flex-wrap gap-8 rounded-md border-2 border-border bg-card p-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-row-title font-bold">Completeness</h2>
        <Meter label="Completeness" value={d.completeness.filled} max={d.completeness.counted} text={`${d.completeness.filled} of ${d.completeness.counted}`} />
        {d.completeness.missing.length > 0 && <p className="text-row-meta">Missing: {d.completeness.missing.map((m) => m.label).join(", ")}</p>}
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="text-row-title font-bold">Verified</h2>
        {verifiedMeter(d.verification, "Verified values")}
      </div>
    </div>
  );
}

/** The two bars at the top of a person's record page (GET /people/{id}); nothing while loading or if it fails. */
export function PersonBars({ id }: { id: string }) {
  const q = usePerson(id);
  return q.data ? <Bars d={q.data} /> : null;
}

function PersonDetail({ id }: { id: string }) {
  const q = usePerson(id);
  if (q.isPending) return <Loading />;
  if (q.error)
    return (
      <div className="flex flex-col gap-3">
        <ErrorNote error={q.error} />
        <Link href="/admin/people" className="underline">
          Back to people
        </Link>
      </div>
    );
  const d = q.data;
  const p = d.record;
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Crumbs items={[...kindCrumbs(undefined, "person"), { label: p.label || p.id }]} />
        <h1 className="text-section-title font-bold">{p.label || p.id}</h1>
        {d.redirected_from && <p className="text-note">This person was merged: you are seeing the person they were merged into.</p>}
        <span className="flex flex-wrap gap-1">
          <Badge tone={d.published ? "ok" : "muted"}>{d.published ? "Published" : "Not published"}</Badge>
          {p.withdrawn && <Badge tone="bad">Withdrawn</Badge>}
        </span>
        <Link href={recordHref(p.id)} className="self-start underline">
          Open the person&apos;s record page to edit or verify
        </Link>
      </div>

      <Bars d={d} />

      <section aria-labelledby="waiting" className="flex flex-col gap-2">
        <h2 id="waiting" className="text-row-title font-bold">
          Values still showing ? ({d.verification.waiting.length})
        </h2>
        {d.verification.waiting.length === 0 ? (
          <p className="text-note text-muted-foreground">Every value is verified.</p>
        ) : (
          <ul className="flex flex-col gap-1 text-note">
            {d.verification.waiting.map((w) => (
              <li key={w.claim_id}>
                <Link className="underline" href={recordHref(w.record)}>
                  {w.record_label || w.record}
                </Link>
                {` · ${w.field_label}: ${w.value_label ?? (formText(w.value) || "—")}`}
              </li>
            ))}
          </ul>
        )}
      </section>

      {d.sections.map((s) => (
        <section key={`${s.kind}/${s.via}`} className="flex flex-col gap-1">
          <h2 className="text-row-title font-bold">
            {s.label} ({s.count} live)
          </h2>
          {s.rows.length === 0 ? (
            <p className="text-row-meta text-muted-foreground">None yet.</p>
          ) : (
            <ul className="flex flex-col gap-1 text-note">
              {s.rows.map((r) => (
                <li key={r.id}>
                  <RecordLink r={r} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <section className="flex flex-col gap-1">
        <h2 className="text-row-title font-bold">Affidavits ({d.affidavits.length})</h2>
        {d.affidavits.length === 0 ? (
          <p className="text-row-meta text-muted-foreground">None.</p>
        ) : (
          <ul className="flex flex-col gap-1 text-note">
            {d.affidavits.map((r) => (
              <li key={r.id}>
                <RecordLink r={r} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-1">
        <h2 className="text-row-title font-bold">Official IDs ({d.external_ids.length})</h2>
        {d.external_ids.length === 0 ? (
          <p className="text-row-meta text-muted-foreground">None.</p>
        ) : (
          <ul className="flex flex-col gap-1 text-note">
            {d.external_ids.map((x) => (
              <li key={x.id} className="break-all">
                <strong>{x.system_label}</strong>: {x.key}
                {x.scope && <span className="text-muted-foreground"> · in {x.scope}</span>}
                {x.retired && (
                  <span className="ml-2">
                    <Badge tone="muted">Retired</Badge>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {(d.merges.merged_into || d.merges.merged_from.length > 0) && (
        <section className="flex flex-col gap-1 text-note">
          <h2 className="text-row-title font-bold">Merges</h2>
          {d.merges.merged_into && (
            <p>
              Merged into{" "}
              <Link className="underline" href={personHref(d.merges.merged_into.id)}>
                {d.merges.merged_into.label || d.merges.merged_into.id}
              </Link>
            </p>
          )}
          {d.merges.merged_from.length > 0 && (
            <p>
              Merged into this person:{" "}
              {d.merges.merged_from.map((m, i) => (
                <span key={m.id}>
                  {i > 0 && ", "}
                  <Link className="underline" href={recordHref(m.id)}>
                    {m.label || m.id}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </section>
      )}
    </section>
  );
}
