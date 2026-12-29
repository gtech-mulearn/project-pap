"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckIcon, CopyIcon, EyeOffIcon, FileTextIcon, PencilIcon, RotateCcwIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { formatPaise } from "@/lib/api/format";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { StaffError, canEdit, canVerify, formText, recordPath, staff, type FieldSpec, type RecordDetail } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { ConsoleTabs, type ConsoleTab } from "./ConsoleTabs";
import { codeLabel, fieldLabels, ownSection, splitLabel } from "./catalogue";
import { PersonBars } from "./PeopleList";
import { rememberRecent } from "./RecentRecords";
import { DataTable, WIDE } from "./DataTable";
import { Crumbs, ErrorNote, Loading, Popup, ReasonAction, kindCrumbs, recordTitle, shortList, useKinds, withAccepted } from "./parts";
import { RecordForm } from "./RecordForm";
import { WORKED_OUT, workedText } from "./RecordFinder";
import { BOUNDARY_KINDS, BoundariesPanel, ObservationDocs, PHOTO_ROLES, PhotosPanel, type ImageRow } from "./RecordFiles";
import { CitedBy, readable, RecordHistory, SectionPanel, useSections } from "./RecordSections";
import { FieldValue, SourceLink, VerifyOne } from "./UnverifiedQueue";

/** The pop-up that is open: a reason-only write, or the values to verify. */
type Panel = null | "withdraw" | "restore" | "verify" | { clear: string };
/** What else a write does, from its preview answer (admin notes N17). */
type Effect = { code: string; message: string; links?: { id: string; label: string }[] };

/** An uploaded source's ID holds its file hash; its first 12 characters are the source's short ID (§33). */
const UPLOADED = "pap-src:sha256:";

const day = (iso: string) => formatDate(iso.slice(0, 10), "en");

/**
 * One record (GET /records/{id}, §29): whether it is on the public site, each value with its source, status and
 * history, and one tab per section of records that hang on it (GET /records/{id}/sections, N5, N26). View (the
 * default) only reads, apart from Verify for checkers (§30); Edit (`edit`, ?edit=1) turns the first tab into the
 * correction form and lets editors change the other tabs. A control the person's roles do not allow is not shown (§9);
 * the API refuses it anyway.
 */
export function RecordView({ id, edit = false }: { id: string; edit?: boolean }) {
  const me = useMe();
  const router = useRouter();
  const queryClient = useQueryClient();
  const kinds = useKinds();
  const record = useQuery({ queryKey: ["staff", "record", id], queryFn: () => staff<RecordDetail>(recordPath(id)) });
  const sections = useSections(id);
  const openedId = record.data?.id;
  const openedLabel = record.data ? recordTitle(record.data) : null;
  useEffect(() => {
    if (openedId && openedLabel) rememberRecent({ id: openedId, label: openedLabel });
  }, [openedId, openedLabel]);
  const [tab, setTab] = useState("details");
  const [panel, setPanel] = useState<Panel>(null);
  const [cascade, setCascade] = useState(false);
  /** The records that belong to this one, when the server says they must be withdrawn with it. */
  const [children, setChildren] = useState<string[]>([]);
  const [effects, setEffects] = useState<Effect[]>([]);

  // A change can show in the sections, the history, a person's bars and the tables: read them again.
  const reload = () => queryClient.invalidateQueries({ queryKey: ["staff"] });

  /** Withdraw, restore and clear: a reason-only write (§29). */
  const action = useMutation({
    mutationFn: ({ path, method, reason, accept = [] }: { path: string; method: string; reason: string; accept?: string[] }) =>
      staff(path, { method, body: withAccepted({ reason, ...(cascade ? { cascade: true } : {}) }, accept) }),
    onSuccess: async () => {
      toast.success(panel === "withdraw" ? "Withdrawn. It is no longer on the public site." : panel === "restore" ? "Restored to the public site." : "Value removed. Its history is kept.");
      setPanel(null);
      setCascade(false);
      if (panel === "withdraw") router.push(self, { scroll: false });
      await reload();
    },
  });

  /** The same reason-only write with ?check=1: the server checks it and saves nothing (admin notes N17). */
  const check = async ({ path, method, reason }: { path: string; method: string; reason: string }) => {
    setEffects([]);
    try {
      const answer = await staff<{ effects?: Effect[] } | null>(path, { method, body: { reason, ...(cascade ? { cascade: true } : {}) }, check: true });
      setEffects(answer?.effects ?? []);
      return answer;
    } catch (e) {
      if (e instanceof StaffError && e.code === "has_children") setChildren(((e.details?.children as unknown[] | undefined) ?? []).map((c) => formText(c)));
      throw e;
    }
  };
  const openPanel = (next: Panel) => {
    action.reset();
    setChildren([]);
    setEffects([]);
    setCascade(false);
    setPanel(next);
  };

  const self = `/admin/record?id=${encodeURIComponent(id)}`;
  if (record.isPending || kinds.isPending) return <Loading />;
  if (record.error || kinds.error) return <ErrorNote error={record.error ?? kinds.error} />;

  const r = record.data;
  const labels = fieldLabels(r.fields);
  const kind = kinds.data.find((k) => k.kind === r.kind);
  const kindName = splitLabel(kind?.label ?? codeLabel(r.kind)).name;
  const unverified = r.fields.filter((f) => f.shown && !f.shown.verified);
  const checker = canVerify(me) && !r.withdrawn;
  const editor = canEdit(me);
  // A withdrawn record is restored first, then edited.
  const editing = editor && edit && !r.withdrawn;
  const title = recordTitle(r);
  const clearing = panel !== null && typeof panel === "object" ? panel.clear : null;
  const write =
    clearing !== null
      ? { path: recordPath(id, `/fields/${encodeURIComponent(clearing)}`), method: "DELETE" }
      : panel === "restore"
        ? { path: recordPath(id, "/restore"), method: "POST" }
        : { path: recordPath(id), method: "DELETE" };

  const tabs: ConsoleTab[] = [
    {
      key: "details",
      label: "Details",
      panel:
        editing && kind ? (
          <div className="rounded-md border-2 border-border bg-card px-4 pt-5 sm:px-6">
          <RecordForm
            // A saved change or a removed value starts the form afresh from the stored values.
            key={r.fields.map((f) => f.shown?.claim_id ?? "").join()}
            kind={kind}
            record={r}
            onRemove={(key) => openPanel({ clear: key })}
            onCancel={() => router.push(self, { scroll: false })}
            onSaved={async () => {
              toast.success("Correction saved. It shows a ? until a checker verifies it.");
              router.push(self, { scroll: false });
              await reload();
            }}
          />
          </div>
        ) : (
          <Details record={r} />
        ),
    },
    ...(sections.data?.sections ?? []).map((s) => {
      const own = ownSection(r.kind, s.kind, s.via);
      return {
        key: `${s.kind}/${s.via}`,
        label: splitLabel(s.label).name,
        count: s.count,
        panel: (
          <SectionPanel
            parent={r.id}
            section={s}
            spec={kinds.data.find((k) => k.kind === s.kind)}
            own={own}
            editing={editing}
            editHref={own && editor && !editing && !r.withdrawn ? `${self}&edit=1` : undefined}
          />
        ),
      };
    }),
    // Photos on the kinds that take them (N31), and any image another kind already has.
    ...(r.kind in PHOTO_ROLES || sections.data?.images.length
      ? [
          {
            key: "photos",
            label: "Photos",
            count: sections.data?.images.length ?? 0,
            panel: <PhotosPanel parent={r.id} parentKind={r.kind} images={(sections.data?.images ?? []) as ImageRow[]} editing={editing && r.kind in PHOTO_ROLES} />,
          },
        ]
      : []),
    ...(BOUNDARY_KINDS.has(r.kind) ? [{ key: "boundaries", label: "Boundaries", panel: <BoundariesPanel place={r.id} editing={editing} /> }] : []),
    ...(r.kind === "field_observation" ? [{ key: "documents", label: "Documents", panel: <ObservationDocs id={r.id} editing={editing} /> }] : []),
    ...(r.kind === "source_record" ? [{ key: "cited", label: "Cited by", panel: <CitedBy id={id} canVerifyAll={checker} /> }] : []),
    { key: "history", label: "History", panel: <RecordHistory id={id} /> },
  ];

  return (
    <article className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <Crumbs items={[...kindCrumbs(kinds.data, r.kind), { label: title }]} />
          <h1 className="mt-1 text-district-name break-words">{title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-note">
            <span className="text-muted-foreground">{kindName}</span>
            {!r.withdrawn && <span className="rounded-full border-2 border-border bg-badge-done-bg px-2.5 py-0.5 text-row-meta">On the public site</span>}
            {unverified.length > 0 ? (
              <span className="rounded-full bg-verify px-2.5 py-0.5 text-row-meta">
                {unverified.length} of {r.fields.filter((f) => f.shown).length} values to verify
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-row-meta">
                <CheckIcon aria-hidden className="size-4" />
                All values verified
              </span>
            )}
            {/* No IDs on screen (D35): staff copy it when they need it. */}
            <button
              type="button"
              className="inline-flex cursor-pointer items-center gap-1.5 text-row-meta text-muted-foreground underline-offset-4 hover:underline"
              onClick={() => void navigator.clipboard.writeText(r.id).then(() => toast.success("Record ID copied."), () => toast.error(`Copy it by hand: ${r.id}`))}
            >
              <CopyIcon aria-hidden className="size-3.5" />
              Copy ID
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {r.id.startsWith(UPLOADED) && (
            <Button asChild variant="outline" size="back" className="h-10 gap-2 px-4">
              <a href={`/api/staff/documents/${r.id.slice(UPLOADED.length, UPLOADED.length + 12)}/file`} target="_blank" rel="noreferrer">
                <FileTextIcon aria-hidden className="size-4" />
                Open file
              </a>
            </Button>
          )}
          {editing && (
            <Button type="button" variant="outline" size="back" className="h-10 gap-2 px-4 text-destructive" onClick={() => openPanel("withdraw")}>
              <EyeOffIcon aria-hidden className="size-4" />
              Withdraw
            </Button>
          )}
          {editor && !r.withdrawn && (
            <Button asChild variant="outline" size="back" className="h-10 gap-2 px-4">
              <Link href={edit ? self : `${self}&edit=1`} scroll={false}>
                {edit ? <CheckIcon aria-hidden className="size-4" /> : <PencilIcon aria-hidden className="size-4" />}
                {edit ? "Done editing" : "Edit"}
              </Link>
            </Button>
          )}
          {checker && !editing && unverified.length > 0 && (
            <Button type="button" size="back" className="h-10 gap-2 px-4" onClick={() => openPanel("verify")}>
              <CheckIcon aria-hidden className="size-4" />
              Verify {unverified.length} {unverified.length === 1 ? "value" : "values"}
            </Button>
          )}
        </div>
      </div>

      {r.withdrawn && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border-2 border-destructive bg-card px-5 py-3 text-note">
          <p>
            <strong>Withdrawn: not on the public site.</strong> Nothing was deleted{editor ? "; restore it to show or edit it again." : "."}
          </p>
          {editor && (
            <Button type="button" size="back" className="h-10 gap-2 px-4" onClick={() => openPanel("restore")}>
              <RotateCcwIcon aria-hidden className="size-4" />
              Restore
            </Button>
          )}
        </div>
      )}
      {r.redirected_from && <p className="rounded-md border-2 border-border bg-card px-5 py-3 text-note">You opened a record that was merged into this one.</p>}

      {!editing && r.kind === "person" && <PersonBars id={r.id} />}
      {!editing && sections.data && <WorkedOut kind={r.kind} row={sections.data.record} />}

      <ErrorNote error={sections.error} />
      {sections.isPending ? <Loading label="Loading the record…" /> : <ConsoleTabs label="Parts of this record" tabs={tabs} value={tab} onChange={setTab} />}

      {panel === "verify" && (
        <VerifyOne item={{ id: r.id, kind: r.kind, label: title, unverified: unverified.length }} kindName={kindName} onRecord onClose={() => setPanel(null)} onVerified={() => setPanel(null)} />
      )}
      {panel !== null && panel !== "verify" && (
        <Popup
          title={clearing !== null ? `Remove “${labels[clearing] ?? clearing}”?` : panel === "withdraw" ? "Withdraw this record?" : "Restore this record?"}
          description={
            clearing !== null
              ? "The value is taken off the public site. Its history is kept."
              : panel === "withdraw"
                ? "It disappears from the public site. Nothing is deleted, and you can restore it at any time."
                : "It is shown on the public site again."
          }
          busy={action.isPending}
          onClose={() => setPanel(null)}
        >
          <ReasonAction
            label={clearing !== null ? "Remove the value" : panel === "withdraw" ? "Withdraw" : "Restore"}
            busyLabel="Saving…"
            busy={action.isPending}
            error={action.error}
            cascade={panel === "withdraw" && children.length > 0 ? { checked: cascade, onChange: setCascade, children } : undefined}
            onCancel={() => setPanel(null)}
            effect={
              <>
                {clearing !== null ? (
                  <>
                    <strong>{labels[clearing] ?? clearing}</strong> on <strong>{title}</strong> will be removed.
                  </>
                ) : panel === "withdraw" ? (
                  <>
                    <strong>{title}</strong> will be hidden from the public site{r.kind === "person" ? ", with their public page" : ""}.
                    {cascade && children.length > 0 && ` The records that belong to it are withdrawn too: ${shortList(children)}.`}
                  </>
                ) : (
                  <>
                    <strong>{title}</strong> will be shown on the public site again.
                  </>
                )}
                <EffectList effects={effects} />
              </>
            }
            onPreview={(reason) => check({ ...write, reason })}
            onSubmit={(reason, accept) => action.mutate({ ...write, reason, accept })}
          />
        </Popup>
      )}
    </article>
  );
}

/** The Details tab in View: every stored value with its status, source and earlier values; empty fields on request. */
function Details({ record: r }: { record: RecordDetail }) {
  const [all, setAll] = useState(false);
  const empty = r.fields.filter((f) => !f.shown && !f.required && f.history.length === 0).length;
  const fields = all ? r.fields : r.fields.filter((f) => f.shown || f.required || f.history.length > 0);
  return (
    <div className="flex flex-col gap-4">
      <DataTable
        footer={
          empty > 0 && (
            <Button type="button" variant="ghost" size="back" className="-ml-3 self-start" aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? "Hide empty fields" : `Show ${empty} empty ${empty === 1 ? "field" : "fields"}`}
            </Button>
          )
        }
      >
        <thead>
          <tr>
            <th scope="col" className="w-2/5 md:w-1/4">
              Field
            </th>
            <th scope="col">Value</th>
            <th scope="col" className={WIDE}>
              Status
            </th>
            <th scope="col" className={WIDE}>
              Source
            </th>
          </tr>
        </thead>
        <tbody>
          {fields.map((f) => {
            const label = splitLabel(f.label);
            const source = f.shown?.source ? <SourceLink id={f.shown.source} text="Open source" /> : <span className="text-muted-foreground">{f.shown ? "No source linked" : "—"}</span>;
            const status = !f.shown ? (
              <span className="text-muted-foreground">—</span>
            ) : f.shown.verified ? (
              <span className="inline-flex items-center gap-1.5">
                <CheckIcon aria-hidden className="size-4" />
                Verified
              </span>
            ) : (
              <span className="rounded-full bg-verify px-2.5 py-0.5 text-row-meta">To verify</span>
            );
            // The stored value is the newest entry: history is worth a look only when there was another.
            const earlier = f.history.filter((h) => h.claim_id !== f.shown?.claim_id);
            return (
              <tr key={f.key} className="align-top">
                <th scope="row" className="break-words text-muted-foreground">
                  {/^name$/i.test(label.name) ? f.label : label.name}
                  {!/^name$/i.test(label.name) && label.note && f.type !== "paise" && <span className="hidden text-row-meta md:block">{label.note}</span>}
                </th>
                <td className="min-w-0 [overflow-wrap:anywhere]">
                  {f.shown ? (
                    <span className="font-bold" lang={f.language}>
                      <FieldValue field={f} value={f.shown.value} />
                    </span>
                  ) : (
                    <span className={f.required ? "text-destructive" : "text-muted-foreground"}>{f.required ? "Missing (required)" : "Not added"}</span>
                  )}
                  {f.shown && (
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-row-meta md:hidden">
                      {status}
                      {source}
                    </span>
                  )}
                  {earlier.length > 0 && (
                    <details className="mt-1 text-row-meta">
                      <summary className="w-fit cursor-pointer text-muted-foreground underline-offset-4 hover:underline">
                        {earlier.length} earlier {earlier.length === 1 ? "value" : "values"}
                      </summary>
                      <ol className="mt-1.5 flex flex-col gap-1.5 border-l-2 border-line pl-3">
                        {earlier.map((h) => (
                          <li key={h.claim_id}>
                            <span className="block">
                              <FieldValue field={f} value={h.value} />
                            </span>
                            <span className="text-muted-foreground">
                              {day(h.recorded_at)}
                              {h.recorded_by && ` by ${h.recorded_by}`}
                              {readable(h.reason) && ` · “${readable(h.reason)}”`}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                </td>
                <td className={cn(WIDE, "whitespace-nowrap")}>{status}</td>
                <td className={cn(WIDE, "whitespace-nowrap")}>
                  {source}
                  {f.shown?.source_kind && <span className="block text-row-meta text-muted-foreground">{codeLabel(f.shown.source_kind)}</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </DataTable>

      {r.withdrawal_history.length > 0 && (
        <section className="rounded-md border-2 border-border bg-card p-5 text-note">
          <h2 className="text-brand">Withdrawn and restored</h2>
          <ul className="mt-2 flex flex-col gap-1.5">
            {r.withdrawal_history.map((h) => (
              <li key={h.claim_id}>
                <strong>{h.value === true || h.value === "true" ? "Withdrawn" : "Restored"}</strong>{" "}
                <span className="text-muted-foreground">
                  {day(h.recorded_at)}
                  {h.recorded_by && ` by ${h.recorded_by}`}
                  {readable(h.reason) && ` · “${readable(h.reason)}”`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/**
 * What the server works out for this record (N33, N35, N37): a promise's or work's status and progress or money, an
 * affidavit's totals by owner. Read only: they follow from the stored values.
 */
function WorkedOut({ kind, row }: { kind: string; row: Record<string, unknown> }) {
  if (kind === "affidavit") {
    const totals = row.totals_paise as { assets?: Record<string, number>; liabilities?: Record<string, number> } | undefined;
    const owners = [...new Set([...Object.keys(totals?.assets ?? {}), ...Object.keys(totals?.liabilities ?? {})])].sort((a, b) => (a === "all" ? 1 : b === "all" ? -1 : 0));
    const money = (v?: number) => (typeof v === "number" ? formatPaise(v, "en") : "—");
    return (
      <section aria-labelledby="worked-out" className="flex flex-col gap-3">
        <div>
          <h2 id="worked-out" className="text-brand">
            Declared totals
          </h2>
          <p className="text-note text-muted-foreground">Added up from the rows below. A pending case is not a conviction.</p>
        </div>
        {owners.length > 0 && (
          <DataTable>
            <thead>
              <tr>
                <th scope="col">Owner</th>
                <th scope="col" className="text-right">
                  Assets
                </th>
                <th scope="col" className="text-right">
                  Liabilities
                </th>
              </tr>
            </thead>
            <tbody>
              {owners.map((o) => (
                <tr key={o} className={cn("tabular-nums", o === "all" && "font-bold")}>
                  <td>{o === "all" ? "Everyone" : codeLabel(o)}</td>
                  <td className="text-right">{money(totals?.assets?.[o])}</td>
                  <td className="text-right">{money(totals?.liabilities?.[o])}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </section>
    );
  }
  const columns = (WORKED_OUT[kind] ?? []).filter((c) => row[c.key] !== undefined);
  if (!columns.length) return null;
  return (
    <dl aria-label="Worked out by PAP from the stored values" title="Worked out by PAP from the stored values; nobody types these" className="flex flex-wrap gap-x-10 gap-y-3 rounded-md border-2 border-border bg-card px-5 py-4 text-note">
      {columns.map((c) => {
        const v = row[c.key];
        return (
          <div key={c.key} className="min-w-0">
            <dt className="text-row-meta text-muted-foreground">{c.title}</dt>
            <dd className="font-bold break-words">{c.text && v && typeof v === "object" ? c.text(v as Record<string, unknown>) : workedText(v)}</dd>
          </div>
        );
      })}
    </dl>
  );
}

/** The preview's `effects`: what else the change does, in the server's words. */
function EffectList({ effects }: { effects: Effect[] }) {
  if (!effects.length) return null;
  return (
    <ul aria-label="What else happens" className="mt-2 list-disc pl-5">
      {effects.map((e) => (
        <li key={e.code}>
          {e.message}
          {e.links?.map((l) => (
            <Link key={l.id} className="ml-2 underline" href={`/admin/record?id=${encodeURIComponent(l.id)}`} target="_blank" rel="noreferrer">
              {l.label}
            </Link>
          ))}
        </li>
      ))}
    </ul>
  );
}

/** A stored value as read: codes and yes/no in words, dates in words, amounts to the exact rupee with lakh or crore beside them. */
export function shownText(field: FieldSpec, value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (field.type === "code" && typeof value === "string") return codeLabel(value);
  if (field.type === "bool") return value === true || value === "true" ? "Yes" : "No";
  if (field.type === "date" && typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return formatDate(value, "en");
  if (field.type === "paise" && typeof value === "number") {
    const exact = `₹${(value / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
    return Math.abs(value) >= 1e7 ? `${exact} (${formatPaise(value, "en").slice(1)})` : exact;
  }
  return formText(value) || "—";
}
