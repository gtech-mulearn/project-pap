"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { StaffError, canEdit, staff } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { Badge, Crumbs, ErrorNote, Labelled, Loading, ReasonAction, inputClass } from "./parts";

/** One staff reply (§36): saved first, then emailed to the reader's verified address. */
type Reply = { id: string; text: string; delivery: string; attempts: number; written_at: string; sent_at: string | null; written_by: string };

/** A reader's message as GET /staff/v1/reports answers it (§36). The sender's email is masked; the phone never shows. */
export type Report = {
  reference: string;
  type: string;
  issue: string | null;
  page_path: string | null;
  suggested_url: string | null;
  record_id: string | null;
  claim_id: string | null;
  description: Record<string, string> | string | null;
  state: "received" | "checked" | "closed";
  resolution: string | null;
  received_at: string | null;
  closed_at: string | null;
  sources: { id: string; source: string | null; title: string | null }[];
  sender: { id: string; email: string | null; blocked: boolean; deleted: boolean; says_they_are: string | null } | null;
  replies: Reply[];
};

/** The API lists 200 a time (MAX_LISTED). */
const PAGE = 200;
export const TYPES: Record<string, string> = {
  comment: "Comment on a work",
  correction: "Error report",
  missing_source: "Error report: record missing",
  record_submission: "Record sent in",
  right_of_reply: "Right of reply",
};
const ISSUES: Record<string, string> = {
  number_wrong: "A number is wrong",
  wrong_person_or_party: "Wrong person or party",
  out_of_date: "Out of date",
  record_missing: "A record is missing",
  translation: "Translation",
  other: "Other",
};
const STATES: Record<string, string> = { received: "Received", checked: "Checked", closed: "Closed" };
const SENDER_ROLES: Record<string, string> = { representative: "the representative", authorised_person: "a person authorised by them", party_office: "the party office" };
const DELIVERY: Record<string, { label: string; tone: "ok" | "warn" | "muted" | "bad" }> = {
  sent: { label: "Emailed", tone: "ok" },
  failed: { label: "Email failed", tone: "bad" },
  sending: { label: "Sending…", tone: "muted" },
  pending: { label: "Waiting to send", tone: "muted" },
  no_email: { label: "Not emailed: no address", tone: "warn" },
};
/** What each way of closing does (§36): the first two put a dated note on the record's public page. */
const RESOLUTIONS: Record<string, string> = {
  corrected: "Corrected: the record was fixed (public note)",
  explained: "Explained: the record stays (public note)",
  answered: "Answered: a reply was sent (nothing public)",
  rejected: "Rejected: spam, abuse or not for us (nothing public)",
};
const PUBLIC = new Set(["corrected", "explained"]);

const label = (map: Record<string, string>, code: string | null) => (code ? (map[code] ?? code) : "");
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "–");
/** The message text: a text map (`{"en": …}`), plain text for older reports. */
const text = (d: Report["description"]) => (typeof d === "string" ? d : Object.values(d ?? {}).filter(Boolean).join("\n\n"));
const stateTone = (s: string) => (s === "received" ? "warn" : s === "checked" ? "ok" : "muted");

type Filters = { state: string; type: string; offset: number };
const href = ({ state, type, offset }: Filters, ref?: string) => {
  const q = new URLSearchParams({ ...(state && { state }), ...(type && { type }), ...(offset && { offset: String(offset) }), ...(ref && { ref }) });
  return `/admin/reports${q.size ? `?${q}` : ""}`;
};

/**
 * Readers' messages (§36): comments on works, error reports and rights of reply sent from the public site. Private:
 * only staff read them here (every role may read; editors and admins reply, check and close). A reply is emailed to
 * the reader's verified address; nothing here is shown on the public site, except the dated note of a report closed
 * as corrected or explained.
 */
export function ReaderFeedback({ filters, reference }: { filters: Filters; reference?: string }) {
  return reference ? <ReportDetail reference={reference} back={href(filters)} /> : <ReportList filters={filters} />;
}

function ReportList({ filters }: { filters: Filters }) {
  const router = useRouter();
  const list = useQuery({
    queryKey: ["staff", "reports", filters],
    queryFn: () => staff<{ reports: Report[]; total: number }>(`reports?${new URLSearchParams({ ...(filters.state && { state: filters.state }), ...(filters.type && { type: filters.type }), offset: String(filters.offset) })}`),
  });
  const total = list.data?.total ?? 0;
  const go = (next: Partial<Filters>) => router.push(href({ ...filters, offset: 0, ...next }));

  return (
    <section className="flex flex-col gap-5">
      <div>
        <Crumbs items={[{ label: "Reader feedback" }]} />
        <h1 className="text-section-title font-bold">Reader feedback</h1>
        <p className="text-note text-muted-foreground">
          Comments, error reports and rights of reply sent from the public site. They are private: only staff see them here, and replies go to the reader by email.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 md:max-w-xl">
        <Labelled id="reports-state" label="Status">
          <select id="reports-state" className={inputClass} value={filters.state} onChange={(e) => go({ state: e.target.value })}>
            <option value="">Every status</option>
            {Object.entries(STATES).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </Labelled>
        <Labelled id="reports-type" label="Type">
          <select id="reports-type" className={inputClass} value={filters.type} onChange={(e) => go({ type: e.target.value })}>
            <option value="">Every type</option>
            {Object.entries(TYPES).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </Labelled>
      </div>
      {list.isPending && <Loading />}
      <ErrorNote error={list.error} />
      {list.data && total === 0 && <p className="text-note">No messages{filters.state || filters.type ? " with these filters" : " yet"}.</p>}
      {list.data && total > 0 && (
        <>
          <p role="status" className="text-row-meta text-muted-foreground">
            {total} {total === 1 ? "message" : "messages"}, newest first{list.isFetching && " · Loading…"}
          </p>
          <ul className="flex flex-col divide-y-2 divide-border rounded-md border-2 border-border bg-card">
            {list.data.reports.map((r) => (
              <li key={r.reference}>
                <Link href={href(filters, r.reference)} className="flex flex-col gap-1 p-3 text-note hover:bg-accent">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{r.reference}</span>
                    <span>{label(TYPES, r.type)}</span>
                    {r.issue && <span className="text-muted-foreground">· {label(ISSUES, r.issue)}</span>}
                    <Badge tone={stateTone(r.state)}>{label(STATES, r.state)}</Badge>
                    {r.replies.some((x) => x.delivery === "failed") && <Badge tone="bad">Email failed</Badge>}
                  </span>
                  <span className="line-clamp-2 break-words">{text(r.description)}</span>
                  <span className="text-row-meta text-muted-foreground">
                    {when(r.received_at)}
                    {r.sender?.email && ` · from ${r.sender.email}`} · {r.replies.length} {r.replies.length === 1 ? "reply" : "replies"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {total > PAGE && (
            <nav aria-label="Pages" className="flex items-center justify-between gap-2">
              <Button type="button" variant="outline" disabled={filters.offset === 0} onClick={() => router.push(href({ ...filters, offset: Math.max(0, filters.offset - PAGE) }))}>
                Previous
              </Button>
              <span className="text-row-meta text-muted-foreground">
                {filters.offset + 1}–{Math.min(filters.offset + PAGE, total)} of {total}
              </span>
              <Button type="button" variant="outline" disabled={filters.offset + PAGE >= total} onClick={() => router.push(href({ ...filters, offset: filters.offset + PAGE }))}>
                Next
              </Button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}

function ReportDetail({ reference, back }: { reference: string; back: string }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const report = useQuery({ queryKey: ["staff", "report", reference], queryFn: () => staff<Report>(`reports/${encodeURIComponent(reference)}`) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["staff"] });
  const r = report.data;
  const editor = canEdit(me);

  return (
    <section className="flex flex-col gap-5">
      <div>
        <Crumbs items={[{ label: "Reader feedback", href: back }, { label: reference }]} />
        <h1 className="flex flex-wrap items-center gap-3 text-section-title font-bold">
          {reference}
          {r && <Badge tone={stateTone(r.state)}>{label(STATES, r.state)}</Badge>}
        </h1>
      </div>
      {report.isPending && <Loading />}
      <ErrorNote error={report.error} />
      {r && (
        <>
          <dl className="grid gap-x-6 gap-y-2 rounded-md border-2 border-border bg-card p-4 text-note sm:grid-cols-[max-content_1fr]">
            <dt className="font-bold">Type</dt>
            <dd>
              {label(TYPES, r.type)}
              {r.issue && ` · ${label(ISSUES, r.issue)}`}
            </dd>
            <dt className="font-bold">Received</dt>
            <dd>{when(r.received_at)}</dd>
            <dt className="font-bold">From</dt>
            <dd className="flex flex-col gap-1">
              {r.sender ? (
                <>
                  <span>{r.sender.email ?? "No email address"}</span>
                  {r.sender.says_they_are && (
                    <span className="flex flex-wrap items-center gap-2">
                      Says they are {label(SENDER_ROLES, r.sender.says_they_are)} <Badge tone="warn">Not checked: confirm who it is before acting</Badge>
                    </span>
                  )}
                  {r.sender.blocked && <Badge tone="bad">Blocked</Badge>}
                  {r.sender.deleted && <span className="text-muted-foreground">The reader deleted their account: a reply cannot be emailed.</span>}
                </>
              ) : (
                <span className="text-muted-foreground">Sent without an account (before 23 December 2026): no reply is possible.</span>
              )}
            </dd>
            {r.record_id && (
              <>
                <dt className="font-bold">About</dt>
                <dd>
                  <Link href={`/admin/record?id=${encodeURIComponent(r.record_id)}`} className="break-all underline">
                    {r.record_id}
                  </Link>
                </dd>
              </>
            )}
            {r.page_path && (
              <>
                <dt className="font-bold">Sent from</dt>
                <dd>
                  {r.page_path.startsWith("/") && !r.page_path.startsWith("//") ? (
                    <a href={r.page_path} target="_blank" rel="noreferrer" className="break-all underline">
                      {r.page_path}
                    </a>
                  ) : (
                    <span className="break-all">{r.page_path}</span>
                  )}
                </dd>
              </>
            )}
            {r.suggested_url && (
              <>
                <dt className="font-bold">Document link</dt>
                <dd>
                  {/* A link the reader typed: opened without our address or a window handle. */}
                  <a href={r.suggested_url} target="_blank" rel="noreferrer noopener nofollow" className="break-all underline">
                    {r.suggested_url}
                  </a>
                </dd>
              </>
            )}
            {r.sources.length > 0 && (
              <>
                <dt className="font-bold">Documents kept</dt>
                <dd className="flex flex-col">
                  {r.sources.map((s) => (
                    <a key={s.id} href={`/source/${encodeURIComponent(s.source ?? s.id)}`} target="_blank" rel="noreferrer" className="underline">
                      {s.title ?? s.id}
                    </a>
                  ))}
                </dd>
              </>
            )}
            {r.state === "closed" && (
              <>
                <dt className="font-bold">Closed</dt>
                <dd>
                  {when(r.closed_at)} · {label(RESOLUTIONS, r.resolution)}
                </dd>
              </>
            )}
          </dl>

          <div className="flex flex-col gap-2">
            <h2 className="text-panel-title font-bold">Message</h2>
            <p className="rounded-md border-2 border-border bg-card p-4 text-body break-words whitespace-pre-wrap">{text(r.description) || "–"}</p>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-panel-title font-bold">Replies</h2>
            {r.replies.length === 0 && <p className="text-note text-muted-foreground">No reply yet.</p>}
            {r.replies.map((x) => (
              <ReplyItem key={x.id} reference={r.reference} reply={x} canResend={editor} onDone={refresh} />
            ))}
            {editor && <ReplyForm report={r} onDone={refresh} />}
          </div>

          {editor && r.state !== "closed" && <ReportActions report={r} onDone={refresh} />}
          {!editor && <p className="text-row-meta text-muted-foreground">Replying, checking and closing are for editors and admins.</p>}
        </>
      )}
    </section>
  );
}

function ReplyItem({ reference, reply, canResend, onDone }: { reference: string; reply: Reply; canResend: boolean; onDone: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const delivery = DELIVERY[reply.delivery] ?? { label: reply.delivery, tone: "muted" as const };
  const resend = async () => {
    setBusy(true);
    setError(null);
    try {
      const answer = await staff<{ delivery: string; changed: boolean }>(`reports/${encodeURIComponent(reference)}/replies/${reply.id}/send`, { method: "POST" });
      toast.success(answer.delivery === "sent" ? "The reply was emailed." : `Delivery: ${DELIVERY[answer.delivery]?.label ?? answer.delivery}.`);
      await onDone();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-2 rounded-md bg-secondary p-3 text-note">
      <p className="flex flex-wrap items-center gap-2 text-row-meta">
        <span className="font-bold">{reply.written_by}</span>
        <span className="text-muted-foreground">{when(reply.written_at)}</span>
        <Badge tone={delivery.tone}>{delivery.label}</Badge>
        {reply.sent_at && <span className="text-muted-foreground">sent {when(reply.sent_at)}</span>}
        {reply.attempts > 1 && <span className="text-muted-foreground">{reply.attempts} tries</span>}
      </p>
      <p className="break-words whitespace-pre-wrap">{reply.text}</p>
      {canResend && reply.delivery === "failed" && (
        <Button type="button" variant="outline" className="self-start" disabled={busy} onClick={resend}>
          {busy ? "Sending…" : "Try the email again"}
        </Button>
      )}
      <ErrorNote error={error} />
    </div>
  );
}

/** The most a reply holds (feedback.MAX_REPLY). */
const REPLY_MAX = 4000;

/** POST reports/{ref}/reply: previewed first (?check=1 saves and sends nothing), then saved and emailed once per draft. */
function ReplyForm({ report, onDone }: { report: Report; onDone: () => Promise<void> }) {
  const [draft, setDraft] = useState("");
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [previewed, setPreviewed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  if (!report.sender) return null;
  if (report.sender.deleted) return <p className="text-note text-muted-foreground">No reply can be sent: the reader deleted their account.</p>;

  const send = async (check: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const answer = await staff<{ delivery?: string }>(`reports/${encodeURIComponent(report.reference)}/reply`, {
        method: "POST",
        body: { text: draft.trim(), reply_key: key, seen_replies: report.replies.length },
        check,
      });
      if (check) return setPreviewed(true);
      toast.success(answer.delivery === "sent" ? "Reply saved and emailed." : `Reply saved. Delivery: ${DELIVERY[answer.delivery ?? ""]?.label ?? answer.delivery}.`);
      setDraft("");
      setPreviewed(false);
      setKey(crypto.randomUUID());
      await onDone();
    } catch (e) {
      setPreviewed(false);
      setError(e);
      // A colleague replied meanwhile: show their reply before this one goes.
      if (e instanceof StaffError && e.code === "changed_meanwhile") await onDone();
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="flex flex-col gap-3 rounded-md border-2 border-border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        void send(!previewed);
      }}
    >
      <Labelled id="reply-text" label="Reply to the reader" hint={`Emailed to ${report.sender.email ?? "the reader's verified address"}. No phone numbers or email addresses. ${draft.length}/${REPLY_MAX}`}>
        <textarea
          id="reply-text"
          className={cn(inputClass, "h-32 py-2")}
          value={draft}
          maxLength={REPLY_MAX}
          onChange={(e) => (setDraft(e.target.value), setPreviewed(false))}
        />
      </Labelled>
      {report.sender.blocked && <p className="text-row-meta text-muted-foreground">This reader is blocked; the reply is still emailed.</p>}
      <ErrorNote error={error} />
      {previewed && (
        <p role="status" className="rounded-md border-2 border-foreground p-3 text-note">
          Preview: the server accepts this reply. Nothing is sent until you confirm.
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={busy || !draft.trim()}>
          {busy ? (previewed ? "Sending…" : "Checking…") : previewed ? "Confirm: send the reply by email" : "Preview"}
        </Button>
        {previewed && (
          <Button type="button" variant="outline" disabled={busy} onClick={() => setPreviewed(false)}>
            Edit
          </Button>
        )}
      </div>
    </form>
  );
}

/** Check (received → checked) and close, each with a reason, a preview and a confirmation (ReasonAction). */
function ReportActions({ report, onDone }: { report: Report; onDone: () => Promise<void> }) {
  const [open, setOpen] = useState<"check" | "close" | null>(null);
  const [resolution, setResolution] = useState("");
  const [noteEn, setNoteEn] = useState("");
  const [noteMl, setNoteMl] = useState("");
  const [claimId, setClaimId] = useState("");
  const [recordId, setRecordId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const path = (action: string) => `reports/${encodeURIComponent(report.reference)}/${action}`;
  // A comment is private: it ends only as answered or rejected (§36).
  const choices = Object.keys(RESOLUTIONS).filter((k) => report.type !== "comment" || !PUBLIC.has(k));
  const isPublic = PUBLIC.has(resolution);
  const closeBody = (reason: string) => ({
    resolution,
    reason,
    ...(isPublic && { note: noteMl.trim() ? { en: noteEn.trim(), ml: noteMl.trim() } : { en: noteEn.trim() } }),
    ...(resolution === "corrected" && { claim_id: claimId.trim() }),
    ...(isPublic && !report.record_id && recordId.trim() && { record_id: recordId.trim() }),
  });

  const submit = async (body: object, action: string) => {
    setBusy(true);
    setError(null);
    try {
      await staff(path(action), { method: "POST", body });
      toast.success(action === "check" ? "Marked as checked." : "Closed.");
      setOpen(null);
      await onDone();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-panel-title font-bold">Work on this message</h2>
      {!open && (
        <div className="flex flex-wrap gap-2">
          {report.state === "received" && (
            <Button type="button" variant="outline" onClick={() => (setOpen("check"), setError(null))}>
              Mark as checked
            </Button>
          )}
          <Button type="button" variant="outline" onClick={() => (setOpen("close"), setError(null))}>
            Close…
          </Button>
        </div>
      )}
      {open === "check" && (
        <ReasonAction
          label="Mark as checked"
          busyLabel="Saving…"
          effect="The message moves from Received to Checked: you have read it and compared it with the record."
          onPreview={(reason) => staff(path("check"), { method: "POST", body: { reason }, check: true })}
          onSubmit={(reason) => void submit({ reason }, "check")}
          error={error}
          busy={busy}
          onCancel={() => setOpen(null)}
        />
      )}
      {open === "close" && (
        <div className="flex flex-col gap-3 rounded-md border-2 border-border bg-card p-4">
          <Labelled id="close-resolution" label="How it ends" hint="A closed message is never reopened.">
            <select id="close-resolution" className={inputClass} value={resolution} onChange={(e) => setResolution(e.target.value)}>
              <option value="">Choose…</option>
              {choices.map((k) => (
                <option key={k} value={k} disabled={k === "answered" && report.replies.length === 0}>
                  {RESOLUTIONS[k]}
                  {k === "answered" && report.replies.length === 0 ? " (reply first)" : ""}
                </option>
              ))}
            </select>
          </Labelled>
          {resolution === "corrected" && (
            <Labelled id="close-claim" label="Claim ID of the correcting edit" hint="The edit that fixed the record, made after this message came in: copy its claim ID from the record's history.">
              <input id="close-claim" className={inputClass} value={claimId} onChange={(e) => setClaimId(e.target.value)} />
            </Labelled>
          )}
          {isPublic && !report.record_id && resolution === "explained" && (
            <Labelled id="close-record" label="Record the note goes on" hint="This message names no record: give the record's ID.">
              <input id="close-record" className={inputClass} value={recordId} onChange={(e) => setRecordId(e.target.value)} />
            </Labelled>
          )}
          {isPublic && (
            <>
              <Labelled id="close-note-en" label="Public note, English (required)" hint="Shown, dated, on the record's public page. Never quote the reader or name them.">
                <textarea id="close-note-en" className={cn(inputClass, "h-20 py-2")} value={noteEn} onChange={(e) => setNoteEn(e.target.value)} />
              </Labelled>
              <Labelled id="close-note-ml" label="Public note, Malayalam (optional)">
                <textarea id="close-note-ml" lang="ml" className={cn(inputClass, "h-20 py-2")} value={noteMl} onChange={(e) => setNoteMl(e.target.value)} />
              </Labelled>
            </>
          )}
          {resolution && (
            <ReasonAction
              // A changed choice or note starts the preview again.
              key={JSON.stringify(closeBody(""))}
              label="Close the message"
              busyLabel="Closing…"
              effect={isPublic ? "The message closes and the note above appears, dated, on the record's public page." : "The message closes. Nothing is shown on the public site."}
              onPreview={(reason) => staff(path("close"), { method: "POST", body: closeBody(reason), check: true })}
              onSubmit={(reason) => void submit(closeBody(reason), "close")}
              error={error}
              busy={busy}
              onCancel={() => setOpen(null)}
            />
          )}
          {!resolution && (
            <Button type="button" variant="outline" className="self-start" onClick={() => setOpen(null)}>
              Cancel
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
