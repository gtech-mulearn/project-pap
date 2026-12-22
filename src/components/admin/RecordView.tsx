"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui";
import { formatPaise } from "@/lib/api/format";
import { StaffError, canEdit, canVerify, formText, recordPath, staff, type FieldSpec, type RecordDetail } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { codeLabel, fieldLabels, splitLabel } from "./catalogue";
import { CHILDREN } from "./hints";
import { rememberRecent } from "./RecentRecords";
import { Badge, Crumbs, ErrorNote, Loading, ReasonAction, kindCrumbs, recordTitle, shortList, useKinds, withAccepted } from "./parts";
import { RecordForm } from "./RecordForm";
import { CitedBy, LinkedRecords, readable, RecordHistory } from "./RecordSections";

type Panel = null | "edit" | "withdraw" | "restore" | { clear: string };
/** What else a write does, from its preview answer (admin notes N17). */
type Effect = { code: string; message: string; links?: { id: string; label: string }[] };

/** An uploaded source's ID holds its file hash; its first 12 characters are the source's short ID (§33). */
const UPLOADED = "pap-src:sha256:";

/**
 * One record (GET /records/{id}, §29): publication status (live or withdrawn), each value's verification status
 * (verified, or ? awaiting a checker), its source and history. Editors correct, clear, withdraw and restore; checkers
 * verify (§30). A control the person's roles do not allow is not shown (§9); the API refuses it anyway.
 */
export function RecordView({ id }: { id: string }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const kinds = useKinds();
  const key = ["staff", "record", id];
  const record = useQuery({ queryKey: key, queryFn: () => staff<RecordDetail>(recordPath(id)) });
  const openedId = record.data?.id;
  const openedLabel = record.data ? recordTitle(record.data) : null;
  useEffect(() => {
    if (openedId && openedLabel) rememberRecent({ id: openedId, label: openedLabel });
  }, [openedId, openedLabel]);
  const [panel, setPanel] = useState<Panel>(null);
  const [cascade, setCascade] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [checkError, setCheckError] = useState<unknown>(null);
  const [effects, setEffects] = useState<Effect[]>([]);

  const reload = () => queryClient.invalidateQueries({ queryKey: key });

  /** Withdraw, restore and clear: a reason-only write (§29). */
  const action = useMutation({
    mutationFn: ({ path, method, reason, accept = [] }: { path: string; method: string; reason: string; accept?: string[] }) =>
      staff(path, { method, body: withAccepted({ reason, ...(cascade ? { cascade: true } : {}) }, accept) }),
    onSuccess: async () => {
      toast.success("Saved.");
      setPanel(null);
      setCascade(false);
      await reload();
    },
  });

  /** The same reason-only write with ?check=1: the server checks it and saves nothing (admin notes N17). */
  const check = async ({ path, method, reason }: { path: string; method: string; reason: string }) => {
    setCheckError(null);
    setEffects([]);
    try {
      const answer = await staff<{ effects?: Effect[] } | null>(path, { method, body: { reason, ...(cascade ? { cascade: true } : {}) }, check: true });
      setEffects(answer?.effects ?? []);
      return answer;
    } catch (e) {
      setCheckError(e);
      throw e;
    }
  };

  /** POST /records/{id}/verify with the claims the checker looked at, so a value changed meanwhile is not verified. */
  const verify = useMutation({
    mutationFn: (fields: string[]) => {
      const expected = Object.fromEntries(record.data!.fields.filter((f) => fields.includes(f.key) && f.shown).map((f) => [f.key, f.shown!.claim_id]));
      return staff<{ verified: string[]; already_verified: string[] }>(recordPath(id, "/verify"), { method: "POST", body: { fields, expected } });
    },
    onSuccess: async (answer) => {
      toast.success(`Verified: ${answer.verified.map((k) => labels[k] ?? k).join(", ") || "nothing new"}.`);
      setPicked(new Set());
      await reload();
    },
  });

  if (record.isPending || kinds.isPending) return <Loading />;
  if (record.error || kinds.error) return <ErrorNote error={record.error ?? kinds.error} />;

  const r = record.data;
  const labels = fieldLabels(r.fields);
  const kind = kinds.data.find((k) => k.kind === r.kind);
  const unverified = r.fields.filter((f) => f.shown && !f.shown.verified);
  const editor = canEdit(me);
  const checker = canVerify(me);
  const refusal = action.error ?? checkError;
  const hasChildren = refusal instanceof StaffError && refusal.code === "has_children";
  const children = hasChildren ? ((refusal as StaffError).details?.children as unknown[] | undefined)?.map((c) => formText(c)) ?? [] : [];
  const title = recordTitle(r);
  const addable = (CHILDREN[r.kind] ?? []).flatMap((c) => {
    const spec = kinds.data.find((k) => k.kind === c.kind && k.can_create);
    return spec ? [{ ...c, label: splitLabel(spec.label).name }] : [];
  });

  return (
    <article className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Crumbs items={[...kindCrumbs(kinds.data, r.kind), { label: title }]} />
        <h1 className="text-section-title font-bold break-words">{title}</h1>
        <code className="text-row-meta break-all text-muted-foreground">{r.id}</code>
        {r.id.startsWith(UPLOADED) && (
          <a className="self-start text-note underline" href={`/api/staff/documents/${r.id.slice(UPLOADED.length, UPLOADED.length + 12)}/file`} target="_blank" rel="noreferrer">
            Open the stored file (new tab)
          </a>
        )}
        {r.redirected_from && <p className="text-note">Opened from {r.redirected_from}, which was merged into this record.</p>}
        <div className="flex flex-wrap gap-2">
          {r.withdrawn ? <Badge tone="bad">Withdrawn: not on the public site</Badge> : <Badge tone="ok">Live on the public site</Badge>}
          {unverified.length > 0 ? <Badge tone="warn">? {unverified.length} value(s) awaiting a checker</Badge> : <Badge tone="ok">All values verified</Badge>}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {editor && !r.withdrawn && kind && (
          <Button variant={panel === "edit" ? "default" : "outline"} onClick={() => setPanel(panel === "edit" ? null : "edit")}>
            Correct values
          </Button>
        )}
        {editor && !r.withdrawn && (
          <Button variant="outline" onClick={() => (action.reset(), setCheckError(null), setPanel("withdraw"))}>
            Withdraw
          </Button>
        )}
        {editor && r.withdrawn && (
          <Button variant="outline" onClick={() => (action.reset(), setCheckError(null), setPanel("restore"))}>
            Restore
          </Button>
        )}
      </div>

      {panel === "edit" && kind && (
        <RecordForm
          kind={kind}
          record={r}
          onSaved={async () => {
            toast.success("Correction saved. It shows a ? until a checker verifies it.");
            setPanel(null);
            await reload();
          }}
        />
      )}
      {(panel === "withdraw" || panel === "restore") && (
        <ReasonAction
          label={panel === "withdraw" ? "Withdraw record" : "Restore record"}
          busyLabel="Saving…"
          busy={action.isPending}
          error={action.error}
          cascade={panel === "withdraw" && hasChildren ? { checked: cascade, onChange: setCascade, children } : undefined}
          onCancel={() => setPanel(null)}
          effect={
            <>
              {panel === "withdraw" ? (
                <>
                  <strong>{title}</strong> will be withdrawn: it disappears from the public site{r.kind === "person" ? " (their public page is hidden)" : ""}, and staff can still find it and
                  restore it at any time.{cascade && children.length > 0 && ` The records that belong to it are withdrawn too: ${shortList(children)}.`}
                </>
              ) : (
                <>
                  <strong>{title}</strong> will be restored and shown on the public site again.
                </>
              )}
              <EffectList effects={effects} />
            </>
          }
          onPreview={(reason) => check(panel === "withdraw" ? { path: recordPath(id), method: "DELETE", reason } : { path: recordPath(id, "/restore"), method: "POST", reason })}
          onSubmit={(reason, accept) =>
            action.mutate(panel === "withdraw" ? { path: recordPath(id), method: "DELETE", reason, accept } : { path: recordPath(id, "/restore"), method: "POST", reason, accept })
          }
        />
      )}
      {panel !== null && typeof panel === "object" && (
        <ReasonAction
          label={`Clear “${labels[panel.clear] ?? panel.clear}”`}
          busyLabel="Clearing…"
          busy={action.isPending}
          error={action.error}
          onCancel={() => setPanel(null)}
          effect={
            <>
              The value of <strong>{labels[panel.clear] ?? panel.clear}</strong> on <strong>{title}</strong> will be removed. Its history is kept.
              <EffectList effects={effects} />
            </>
          }
          onPreview={(reason) => check({ path: recordPath(id, `/fields/${encodeURIComponent(panel.clear)}`), method: "DELETE", reason })}
          onSubmit={(reason, accept) => action.mutate({ path: recordPath(id, `/fields/${encodeURIComponent(panel.clear)}`), method: "DELETE", reason, accept })}
        />
      )}

      {editor && !r.withdrawn && addable.length > 0 && (
        <section aria-labelledby="add-linked" className="flex flex-col gap-2 rounded-md border-2 border-border bg-card p-4">
          <h2 id="add-linked" className="text-row-title font-bold">
            Add to {title}
          </h2>
          <p className="text-note text-muted-foreground">Each record added here is linked to {title} automatically.</p>
          <div className="flex flex-wrap gap-2">
            {addable.map((c) => (
              <Link
                key={c.kind}
                href={`/admin/new?${new URLSearchParams({ kind: c.kind, field: c.field, parent: r.id })}`}
                className={buttonVariants({ variant: "outline" })}
              >
                + Add {c.label.toLowerCase()}
              </Link>
            ))}
          </div>
        </section>
      )}

      {checker && !r.withdrawn && unverified.length > 0 && (
        <section className="flex flex-col gap-2 rounded-md border-2 border-foreground bg-card p-4">
          <h2 className="text-row-title font-bold">Verify</h2>
          <p className="text-note">Check each value against its cited source, tick it, then verify. The ? then drops on the public site.</p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={verify.isPending || picked.size === 0} onClick={() => verify.mutate([...picked])}>
              {verify.isPending ? "Verifying…" : `Verify ${picked.size} ticked`}
            </Button>
            <Button variant="outline" disabled={verify.isPending} onClick={() => setPicked(new Set(unverified.map((f) => f.key)))}>
              Tick all
            </Button>
          </div>
          <ErrorNote error={verify.error} />
          {verify.error instanceof StaffError && verify.error.code === "changed_meanwhile" && (
            <Button variant="outline" className="self-start" onClick={() => void reload()}>
              Reload the record
            </Button>
          )}
        </section>
      )}

      <section aria-label="Values" className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-note">
          <thead>
            <tr className="border-b-2 border-border text-row-meta text-muted-foreground">
              {checker && !r.withdrawn && <th className="p-2">Tick</th>}
              <th className="p-2">Field</th>
              <th className="p-2">Value</th>
              <th className="p-2">Status</th>
              <th className="p-2">Source</th>
              <th className="p-2" />
            </tr>
          </thead>
          <tbody>
            {r.fields.map((f) => (
              <tr key={f.key} className="border-b border-border align-top">
                {checker && !r.withdrawn && (
                  <td className="p-2">
                    {f.shown && !f.shown.verified && (
                      <input
                        type="checkbox"
                        aria-label={`Tick ${f.label}`}
                        checked={picked.has(f.key)}
                        onChange={(e) => {
                          const next = new Set(picked);
                          if (e.target.checked) next.add(f.key);
                          else next.delete(f.key);
                          setPicked(next);
                        }}
                      />
                    )}
                  </td>
                )}
                <td className="p-2">
                  <span className="font-bold">{f.label}</span>
                  {f.required && <span className="block text-row-meta text-muted-foreground">Required</span>}
                </td>
                <td className="p-2 break-words">
                  {f.shown ? shownText(f, f.shown.value) : <span className="text-muted-foreground">Not added</span>}
                  {f.history.length > 0 && (
                    <details className="mt-1">
                      <summary className="cursor-pointer text-row-meta text-muted-foreground">History ({f.history.length})</summary>
                      <ol className="mt-1 flex flex-col gap-1 text-row-meta">
                        {f.history.map((h) => (
                          <li key={h.claim_id}>
                            {shownText(f, h.value)} · {h.recorded_at.slice(0, 10)} by {h.recorded_by ?? "?"}
                            {readable(h.reason) && ` · “${readable(h.reason)}”`}
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                </td>
                <td className="p-2">
                  {f.shown ? f.shown.verified ? <Badge tone="ok">Verified</Badge> : <Badge tone="warn">? Awaiting check</Badge> : <Badge tone="muted">—</Badge>}
                </td>
                <td className="p-2 text-row-meta">
                  {f.shown?.source ? (
                    <>
                      <a className="underline" href={`/source/${f.shown.source}`} target="_blank" rel="noreferrer">
                        View source
                      </a>
                      <span className="block text-muted-foreground">{f.shown.source}</span>
                    </>
                  ) : (
                    "—"
                  )}
                  {f.shown?.source_kind && <span className="block text-muted-foreground">{f.shown.source_kind.replace(/_/g, " ")}</span>}
                </td>
                <td className="p-2">
                  {editor && !r.withdrawn && f.shown && !f.required && !f.create_only && (
                    <Button variant="ghost" size="back" onClick={() => (action.reset(), setCheckError(null), setPanel({ clear: f.key }))}>
                      Clear
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <LinkedRecords id={id} />
      {r.kind === "source_record" && <CitedBy id={id} />}

      {r.withdrawal_history.length > 0 && (
        <section className="text-note">
          <h2 className="text-row-title font-bold">Withdrawals and restores</h2>
          <ul className="text-row-meta">
            {r.withdrawal_history.map((h) => (
              <li key={h.claim_id}>
                {h.value === true || h.value === "true" ? "Withdrawn" : "Restored"} · {h.recorded_at.slice(0, 10)} by {h.recorded_by ?? "?"}
                {readable(h.reason) && ` · “${readable(h.reason)}”`}
              </li>
            ))}
          </ul>
        </section>
      )}

      <RecordHistory id={id} />
    </article>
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

/** A stored value as read: codes and yes/no in words, amounts in paise with rupees beside them. */
function shownText(field: FieldSpec, value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (field.type === "code" && typeof value === "string") return codeLabel(value);
  if (field.type === "bool") return value === true || value === "true" ? "Yes" : "No";
  if (field.type === "paise" && typeof value === "number") return `${value} paise (${formatPaise(value, "en")})`;
  return formText(value) || "—";
}
