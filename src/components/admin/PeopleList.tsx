"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { CheckIcon, CircleCheckIcon, MergeIcon, PencilIcon, PlusIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "./Button";
import { Avatar, FilterTabs, PageHeader, Panel, SearchBox } from "./kit";
import { consoleRoutes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { canEdit, canVerify, formText, staff } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { splitLabel } from "./catalogue";
import { ConfirmWrite } from "./ConfirmWrite";
import { DataTable, WIDE, WIDEST, rowClick } from "./DataTable";
import { ROW_CHOICES, setRows, useMenuState } from "./menuState";
import { Picker } from "./Picker";
import { rememberList } from "./remember";
import { VerifyOne, after, type ToVerify } from "./UnverifiedQueue";
import { Badge, Crumbs, ErrorNote, Pager, kindCrumbs, Empty } from "./parts";
import { useTabCounts } from "./useTabCounts";
import { DetailSkeleton, PanelsSkeleton, TableLoading } from "./Skeleton";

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
  values?: Values;
};
type Values = Record<string, { value: unknown; label?: string | null; source?: string | null }>;
type Table = { rows: Person[]; total: number; page: number; pages: number };
type Row = Ref & { withdrawn?: boolean; verification?: Counts; values?: Values };
type Waiting = { claim_id: string; record: string; record_label: string | null; kind: string; field_label: string; value: unknown; value_label: string | null };
export type PersonRecord = {
  published: boolean;
  redirected_from?: string;
  completeness: Completeness;
  record: Row & { merged_into: string | null };
  sections: { kind: string; label: string; via: string; count: number; rows: Row[] }[];
  affidavits: Row[];
  external_ids: { id: string; system_label: string; scope: string | null; key: string; retired: boolean }[];
  merges: { merged_into: Ref | null; merged_from: Ref[] };
  verification: Counts & { waiting: Waiting[] };
};

export type PeopleFilters = { q: string; page: number; sort: string; published: "" | "true" | "false"; complete: "" | "true" | "false"; missingMl: boolean; needsChecking: boolean };

const num = (n: number) => n.toLocaleString("en-IN");

/** The query of GET /staff/v1/people: only the filters that are set. */
export function peopleParams(f: PeopleFilters, size: number): URLSearchParams {
  const p = new URLSearchParams({ page: String(f.page), page_size: String(size) });
  if (f.q.trim()) p.set("q", f.q.trim());
  if (f.sort) p.set("sort", f.sort);
  if (f.published) p.set("published", f.published);
  if (f.complete) p.set("complete", f.complete);
  if (f.missingMl) p.set("missing", "name_ml");
  if (f.needsChecking) p.set("needs_checking", "true");
  return p;
}

/** The buttons above the table, each with the filters it stands for. */
const VIEWS: Record<string, { label: string; filters?: Partial<PeopleFilters> }> = {
  "": { label: "All" },
  incomplete: { label: "Details missing", filters: { complete: "false" } },
  unverified: { label: "To verify", filters: { needsChecking: true } },
  noml: { label: "No Malayalam name", filters: { missingMl: true } },
  published: { label: "On the public site", filters: { published: "true" } },
  unpublished: { label: "Not on the public site", filters: { published: "false" } },
};
const SORTS = [
  { value: "", label: "Default order" },
  { value: "label", label: "Name A–Z" },
  { value: "completeness", label: "Least complete first" },
  { value: "-completeness", label: "Most complete first" },
  { value: "-family_verification", label: "Most to verify first" },
  { value: "family_verification", label: "Least to verify first" },
];

/** What the address holds. */
export type PeopleSearch = { q: string; view: string; sort: string; page: number };
const href = ({ q, view, sort, page }: PeopleSearch, id?: string) => {
  const p = new URLSearchParams({ ...(q && { q }), ...(view && { view }), ...(sort && { sort }), ...(page > 1 && { page: String(page) }), ...(id && { id }) });
  return `/admin/people${p.size ? `?${p}` : ""}`;
};
export const viewFilters = ({ q, view, sort, page }: PeopleSearch): PeopleFilters => ({
  q,
  page,
  sort,
  published: "",
  complete: "",
  missingMl: false,
  needsChecking: false,
  ...VIEWS[view]?.filters,
});

/** A record's name; one without a name of its own takes that of the first record it points at, such as an office term's post (never the person themselves). */
export function rowName(r: Row): string {
  const others = Object.entries(r.values ?? {}).filter(([field, v]) => field !== "person_id" && v.label);
  return r.label || r.values?.post_id?.label || others[0]?.[1].label || r.id;
}

/** The values still showing ?, one group for each record, in the order the API sends them. */
export function waitingByRecord(waiting: Waiting[]): { record: string; kind: string; label: string | null; values: Waiting[] }[] {
  const groups = new Map<string, { record: string; kind: string; label: string | null; values: Waiting[] }>();
  for (const w of waiting) {
    const group = groups.get(w.record) ?? { record: w.record, kind: w.kind, label: w.record_label, values: [] };
    group.values.push(w);
    groups.set(w.record, group);
  }
  return [...groups.values()];
}

/** "A portrait photo" → "portrait photo", "At least one profile link" → "profile link", "Title" → "title". */
const missingName = (s: string) => {
  const bare = s.replace(/^(an?|at least one) /i, "").replace(/^Name \((English|Malayalam)\)$/, "$1 name");
  if (/^(English|Malayalam)/.test(bare)) return bare;
  return bare.charAt(0).toLowerCase() + bare.slice(1);
};

/** A bar with its numbers in words, e.g. "5 of 7". */
function Meter({ label, value, max, text }: { label: string; value: number; max: number; text: ReactNode }) {
  return (
    <div className="flex min-w-28 flex-col gap-1">
      <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-valuetext={`${value} of ${max}`} className="h-1.5 w-full overflow-hidden rounded-xs bg-muted">
        <div className="h-full bg-badge-done-fg" style={{ width: `${max ? (100 * value) / max : 0}%` }} />
      </div>
      <span className="text-row-meta text-muted-foreground">{text}</span>
    </div>
  );
}

function Done({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 align-middle whitespace-nowrap">
      <CheckIcon aria-hidden className="size-4" />
      {children}
    </span>
  );
}

/** How much of a person is verified, in the table: a tick when nothing is left. */
function VerifiedCell({ c }: { c: Counts }) {
  const all = c.verified + c.not_verified;
  if (!all) return <span className="text-muted-foreground">No values</span>;
  if (!c.not_verified) return <Done>All verified</Done>;
  return <Meter label="Verified values" value={c.verified} max={all} text={`${num(c.not_verified)} left of ${num(all)}`} />;
}

/** The People page (A1, A4, A7–A9): every person, published or not, or one person when `id` is given. */
export function PeopleList({ search, id }: { search: PeopleSearch; id?: string }) {
  return id ? <PersonDetail id={id} back={href(search)} /> : <PeopleTable search={search} />;
}

function ViewTabs({ search, listed }: { search: PeopleSearch; listed?: number }) {
  const codes = Object.keys(VIEWS);
  const counts = useTabCounts(
    ["people"],
    codes.map((view) => ({ key: view, path: `people?${peopleParams(viewFilters({ q: search.q, view, sort: "", page: 1 }), 1)}`, current: view === search.view })),
    listed,
  );
  return (
    <FilterTabs label="Which people" tabs={codes.map((code, i) => ({ key: code, label: VIEWS[code].label, ...counts[i], current: code === search.view, href: href({ ...search, view: code, page: 1 }) }))} />
  );
}

function PeopleTable({ search }: { search: PeopleSearch }) {
  const me = useMe();
  const router = useRouter();
  const { rows: size } = useMenuState();
  const go = (next: Partial<PeopleSearch>) => router.push(href({ ...search, page: 1, ...next }));
  const params = peopleParams(viewFilters(search), size).toString();
  const here = href(search);
  useEffect(() => rememberList("/admin/people", here), [here]);
  const table = useQuery({ queryKey: ["staff", "people", "list", params], placeholderData: keepPreviousData, queryFn: () => staff<Table>(`people?${params}`) });
  const rows = table.data?.rows ?? [];
  const total = table.data?.total ?? 0;
  // An old link, or bigger pages: go to the last page there is.
  const last = Math.max(1, Math.ceil(total / size));
  const past = table.data && !table.isPlaceholderData && search.page > last ? href({ ...search, page: last }) : null;
  useEffect(() => {
    if (past) router.replace(past);
  }, [past, router]);

  return (
    <section className="flex flex-col gap-4">
      <PageHeader crumbs={kindCrumbs(undefined, "person")} title="People" description="Everyone on record, with what is missing and what still needs a checker.">
          {canVerify(me) && (
            <Button asChild variant="outline">
              <Link href="/admin/queue?kind=person">
                <CircleCheckIcon aria-hidden className="size-4" />
                Verify people
              </Link>
            </Button>
          )}
          {canEdit(me) && (
            <Button asChild>
              <Link href="/admin/new?kind=person">
                <PlusIcon aria-hidden className="size-4" />
                Add person
              </Link>
            </Button>
          )}
      </PageHeader>
      <ViewTabs search={search} listed={table.isPlaceholderData ? undefined : table.data?.total} />
      <div className="flex flex-wrap items-center gap-2">
        <SearchBox label="Search people by name, in English or Malayalam" placeholder="Search a name" value={search.q} onSearch={(q) => (search.q ? router.replace : router.push)(href({ ...search, page: 1, q }), { scroll: false })} />
        <Picker label="Order" pill value={search.sort} onChange={(sort) => go({ sort })} options={SORTS} />
      </div>
      {table.isPending && <TableLoading />}
      <ErrorNote error={table.error} onRetry={table.refetch} />
      {table.data && total === 0 && (
        <Empty icon={UsersIcon} title="No people match" hint="Try another name, or another button above.">
          {(search.q || search.view) && (
            <Button variant="outline" onClick={() => router.push("/admin/people")}>
              Show everyone
            </Button>
          )}
        </Empty>
      )}
      {rows.length > 0 && (
        <DataTable
          busy={table.isPlaceholderData}
          footer={<Pager page={search.page} size={size} shown={rows.length} total={total} noun={total === 1 ? "person" : "people"} onPage={(page) => router.push(href({ ...search, page }))} sizes={ROW_CHOICES} onSize={setRows} />}
        >
          <thead>
            <tr>
              <th scope="col">Person</th>
              <th scope="col" className={WIDE}>
                Details
              </th>
              <th scope="col">Verified</th>
              <th scope="col" className={cn(WIDEST, "text-right")}>
                Office terms
              </th>
              <th scope="col" className={cn(WIDEST, "text-right")}>
                Elections
              </th>
              {canEdit(me) && (
                <th scope="col" className={WIDE}>
                  <span className="sr-only">Edit</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const link = href(search, p.id);
              const ml = formText(p.values?.["name.ml"]?.value);
              const missing = p.completeness.missing.map((m) => missingName(m.label)).join(", ");
              return (
                <tr key={p.id} className="cursor-pointer" onClick={rowClick(() => router.push(link))}>
                  <th scope="row">
                    <span className="flex items-center gap-3">
                      <Avatar name={p.label ?? ""} muted={!p.published} />
                      <span className="min-w-0">
                        <Link href={link} className="font-bold break-words underline-offset-4 hover:underline">
                          {p.label || p.id}
                        </Link>
                        {ml && (
                          <span lang="ml" className="block text-row-meta break-words text-muted-foreground">
                            {ml}
                          </span>
                        )}
                        <span className="mt-1 flex flex-wrap gap-1 empty:hidden">
                          {p.withdrawn ? <Badge tone="bad">Withdrawn</Badge> : p.merged_into ? <Badge tone="muted">Merged</Badge> : !p.published && <Badge tone="muted">Not public</Badge>}
                        </span>
                        {missing && <span className="mt-1 block text-row-meta text-muted-foreground md:hidden">Missing: {missing}</span>}
                      </span>
                    </span>
                  </th>
                  <td className={cn(WIDE, "max-w-64")}>
                    {missing ? (
                      <Meter label="Details filled in" value={p.completeness.filled} max={p.completeness.counted} text={`Missing: ${missing}`} />
                    ) : (
                      <Done>Complete</Done>
                    )}
                  </td>
                  <td>
                    <VerifiedCell c={p.family_verification} />
                  </td>
                  <Count n={p.counts?.office_terms} />
                  <Count n={p.counts?.candidacies} />
                  {canEdit(me) && (
                    <td className={cn(WIDE, "w-12")}>
                      {!p.withdrawn && !p.merged_into && (
                        <Link href={consoleRoutes.record(p.id, { edit: "1" })} aria-label={`Edit ${p.label || p.id}`} title="Edit" className="inline-flex size-control-sm items-center justify-center rounded-sm hover:bg-secondary">
                          <PencilIcon aria-hidden className="size-4" />
                        </Link>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      )}
    </section>
  );
}

function Count({ n }: { n: number | undefined }) {
  return <td className={cn(WIDEST, "text-right tabular-nums", !n && "text-muted-foreground")}>{n ?? "–"}</td>;
}

/** The end of an ID: enough to tell two records with the same name apart. */
export const shortId = (id: string) => `ID …${id.slice(-6)}`;

/** Who a person is besides their name (#253): "MLA, Aluva · INC · ID …f50da3". */
export function personLine(d: Pick<PersonRecord, "record" | "sections">): string {
  const rows = d.sections.flatMap((s) => s.rows.filter((r) => !r.withdrawn).map((r) => ({ kind: s.kind, r })));
  const offices = rows.filter(({ kind, r }) => kind === "office_term" && !r.values?.end_on?.value).map(({ r }) => rowName(r));
  const parties = rows.flatMap(({ r }) => r.values?.party_id?.label ?? []);
  return [offices.join("; ") || "no office now", ...new Set(parties), shortId(d.record.id)].join(" · ");
}

export const readPerson = (id: string) => staff<PersonRecord>(`people/${encodeURIComponent(id)}`);

/** One person (GET /staff/v1/people/{id}): sections, affidavits, official IDs, merges and the values still showing ?. */
export const usePerson = (id: string) =>
  useQuery({
    enabled: !!id,
    queryKey: ["staff", "people", "one", id],
    queryFn: () => staff<PersonRecord>(`people/${encodeURIComponent(id)}`),
  });

function DetailsMeter({ c }: { c: Completeness }) {
  return (
    <>
      <Meter label="Details filled in" value={c.filled} max={c.counted} text={`${c.filled} of ${c.counted} filled in`} />
      {c.missing.length > 0 && (
        <ul aria-label="Missing" className="mt-3 flex flex-wrap gap-1.5">
          {c.missing.map((m) => (
            <li key={m.item} className="rounded-xs bg-secondary px-1.5 text-row-meta">
              No {missingName(m.label)}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
const VerifiedMeter = ({ c }: { c: Counts }) => {
  const all = c.verified + c.not_verified;
  return all ? <Meter label="Verified values" value={c.verified} max={all} text={`${num(c.verified)} of ${num(all)} values verified`} /> : <p className="text-muted-foreground">No values yet.</p>;
};

/** The two bars at the top of a person's record page (N10); nothing while loading or if it fails. */
export function PersonBars({ id }: { id: string }) {
  const q = usePerson(id);
  if (q.isPending) return <PanelsSkeleton label="Loading what is missing…" />;
  if (!q.data) return null;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Panel title="Details">
        <DetailsMeter c={q.data.completeness} />
      </Panel>
      <Panel title="Verified">
        <VerifiedMeter c={q.data.verification} />
      </Panel>
    </div>
  );
}

export function RecordRows({ rows }: { rows: Row[] }) {
  return (
    <ul className="divide-y divide-line">
      {rows.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5 first:pt-0 last:pb-0">
          <Link href={consoleRoutes.record(r.id)} className="min-w-0 break-words underline-offset-4 hover:underline">
            {rowName(r)}
          </Link>
          {r.withdrawn ? <Badge tone="bad">Withdrawn</Badge> : !!r.verification?.not_verified && <span className="rounded-xs bg-verify px-1.5 text-row-meta font-bold text-foreground whitespace-nowrap">{r.verification.not_verified} to verify</span>}
        </li>
      ))}
    </ul>
  );
}

const GROUPS_SHOWN = 4;
function WaitingCard({ d }: { d: PersonRecord }) {
  const me = useMe();
  const [all, setAll] = useState(false);
  /** The record whose Verify button was pressed. */
  const [one, setOne] = useState<ToVerify | null>(null);
  const groups = waitingByRecord(d.verification.waiting);
  const names = new Map(d.sections.flatMap((s) => s.rows.map((r) => [r.id, rowName(r)] as const)));
  const kinds = new Map(d.sections.map((s) => [s.kind, splitLabel(s.label).name]));
  const nameOf = (g: (typeof groups)[number]) => (g.record === d.record.id ? "Personal details" : (names.get(g.record) ?? g.label ?? g.record));
  const kindOf = (code: string) => kinds.get(code) ?? "Person";
  const items = groups.map((g): ToVerify => ({ id: g.record, kind: g.kind, label: nameOf(g), unverified: g.values.length }));
  if (groups.length === 0 && !one) return null;
  return (
    <Panel title="Waiting for a checker" count={d.verification.waiting.length}>
      <ul className="divide-y divide-line">
        {(all ? groups : groups.slice(0, GROUPS_SHOWN)).map((g) => (
          <li key={g.record} className="py-3 first:pt-0 last:pb-0">
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0">
                <Link href={consoleRoutes.record(g.record)} className="font-bold break-words underline-offset-4 hover:underline">
                  {nameOf(g)}
                </Link>
                {kinds.has(g.kind) && <span className="text-muted-foreground"> · {kinds.get(g.kind)}</span>}
              </p>
              {canVerify(me) && (
                <Button size="sm" aria-label={`Verify ${nameOf(g)}`} onClick={() => setOne(items.find((it) => it.id === g.record)!)}>
                  Verify
                </Button>
              )}
            </div>
            <dl className="mt-1.5 grid grid-cols-[minmax(6rem,10rem)_1fr] gap-x-4 gap-y-1">
              {g.values.map((w) => (
                <div key={w.claim_id} className="contents">
                  <dt className="text-muted-foreground">{w.field_label}</dt>
                  <dd className="min-w-0 break-words">{w.value_label ?? (formText(w.value) || "–")}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      {groups.length > GROUPS_SHOWN && (
        <Button size="sm" variant="outline" className="mt-4" onClick={() => setAll(!all)}>
          {all ? "Show less" : `Show ${groups.length - GROUPS_SHOWN} more`}
        </Button>
      )}
      {one && <VerifyOne item={one} kindName={kindOf(one.kind)} next={after(items, one)} onNext={setOne} onClose={() => setOne(null)} />}
    </Panel>
  );
}

/** One entry of GET /merges?person= (§34), newest first; a reversal names the merge it `reverses`. */
type MergeEntry = { id: string; action: string; from: string; into: string; reverses: string | null };

/** Undo one merge: its ID comes from the kept person's merge history, and nothing shows when it is not there. */
function UndoMerge({ from, into }: { from: Ref; into: Ref }) {
  const [open, setOpen] = useState(false);
  const history = useQuery({
    queryKey: ["staff", "merges", into.id],
    queryFn: () => staff<{ merges: MergeEntry[] }>(`merges?${new URLSearchParams({ person: into.id })}`).then((r) => r.merges),
  });
  if (history.error) return <ErrorNote error={history.error} onRetry={history.refetch} />;
  const merge = history.data?.find((e) => e.action === "merge" && e.from === from.id && !history.data.some((r) => r.reverses === e.id));
  if (!merge) return null;
  const [name, kept] = [from.label || from.id, into.label || into.id];
  return (
    <>
      {" · "}
      <button type="button" aria-label={`Undo the merge of ${name}`} className="cursor-pointer underline underline-offset-4" onClick={() => setOpen(true)}>
        Undo
      </button>
      {open && (
        <ConfirmWrite
          title={`Undo the merge of ${name}?`}
          description="The two people show separately again, each with their own records."
          path={`merges/${encodeURIComponent(merge.id)}/reverse`}
          body={{}}
          label="Undo the merge"
          effect={
            <>
              <strong>{name}</strong> and <strong>{kept}</strong> will be two people again.
            </>
          }
          saved="Merge undone. They are two people again."
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function PersonDetail({ id, back }: { id: string; back: string }) {
  const me = useMe();
  const q = usePerson(id);
  const crumbs = kindCrumbs(undefined, "person").map((c) => (c.href ? { ...c, href: back } : c));
  if (!q.data)
    return (
      <section className="flex flex-col gap-4">
        <Crumbs items={[...crumbs, { label: "Person" }]} />
        {q.isPending && <DetailSkeleton />}
        <ErrorNote error={q.error} onRetry={q.refetch} />
      </section>
    );
  const d = q.data;
  const p = d.record;
  const name = p.label || p.id;
  const ml = formText(p.values?.["name.ml"]?.value);
  const filled = d.sections.filter((s) => s.rows.length > 0);
  const none = [...d.sections.filter((s) => s.rows.length === 0).map((s) => splitLabel(s.label).name), ...(d.affidavits.length ? [] : ["Affidavit"])];
  const { merged_into: into, merged_from: from } = d.merges;
  return (
    <section className="flex flex-col gap-4">
      <div>
        <Crumbs items={[...crumbs, { label: name }]} />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={p.label ?? ""} large muted={!d.published} />
            <div className="min-w-0">
              <h1 className="text-page-title break-words">{name}</h1>
              <p className="flex flex-wrap items-center gap-2 text-note text-muted-foreground">
                {ml && <span lang="ml">{ml}</span>}
                <Badge tone={d.published ? "ok" : "muted"}>{d.published ? "On the public site" : "Not on the public site"}</Badge>
                {p.withdrawn && <Badge tone="bad">Withdrawn</Badge>}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canEdit(me) && !p.withdrawn && !into && (
              <Button asChild variant="outline">
                <Link href={consoleRoutes.merge(p.id)}>
                  <MergeIcon aria-hidden className="size-4" />
                  Merge a duplicate
                </Link>
              </Button>
            )}
            <Button asChild>
              <Link href={canEdit(me) && !p.withdrawn ? consoleRoutes.record(p.id, { edit: "1" }) : consoleRoutes.record(p.id)}>
                <PencilIcon aria-hidden className="size-4" />
                {canEdit(me) && !p.withdrawn ? "Edit record" : "Open record"}
              </Link>
            </Button>
          </div>
        </div>
      </div>
      {d.redirected_from && <p className="notice-warn p-3 text-note">The person you opened was merged into this one.</p>}
      <div className="grid items-start gap-4 desk:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <WaitingCard d={d} />
          {filled.map((s) => (
            <Panel key={`${s.kind}/${s.via}`} title={splitLabel(s.label).name} count={s.count}>
              <RecordRows rows={s.rows} />
            </Panel>
          ))}
          {d.affidavits.length > 0 && (
            <Panel title="Affidavit" count={d.affidavits.length}>
              <RecordRows rows={d.affidavits} />
            </Panel>
          )}
          {none.length > 0 && (
            <p className="text-note text-muted-foreground">
              <strong>Nothing recorded yet:</strong> {none.join(", ")}.
            </p>
          )}
        </div>
        <div className="order-first flex min-w-0 flex-col gap-4 desk:order-none">
          <Panel title="Details">
            <DetailsMeter c={d.completeness} />
          </Panel>
          <Panel title="Verified">
            <VerifiedMeter c={d.verification} />
          </Panel>
          {d.external_ids.length > 0 && (
            <Panel title="Official IDs">
              <dl className="flex flex-col gap-3">
                {d.external_ids.map((x) => (
                  <div key={x.id}>
                    <dt className="text-row-meta text-muted-foreground">
                      {x.system_label}
                      {x.retired && " (retired)"}
                    </dt>
                    <dd className="break-all" title={x.scope ?? undefined}>
                      {x.key}
                    </dd>
                  </div>
                ))}
              </dl>
            </Panel>
          )}
          {(into || from.length > 0) && (
            <Panel title="Merges">
              <ul className="flex flex-col gap-2">
                {into && (
                  <li>
                    Merged into{" "}
                    <Link className="font-bold underline underline-offset-4" href={consoleRoutes.person(into.id)}>
                      {into.label || into.id}
                    </Link>
                  </li>
                )}
                {from.map((m) => (
                  <li key={m.id}>
                    <Link className="font-bold underline underline-offset-4" href={consoleRoutes.record(m.id)}>
                      {m.label || m.id}
                    </Link>{" "}
                    was merged into this person
                    {canEdit(me) && <UndoMerge from={m} into={p} />}
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </section>
  );
}
