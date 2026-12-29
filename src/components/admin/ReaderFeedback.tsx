"use client";

import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArchiveIcon, CheckIcon, InboxIcon, SendIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { StaffError, canEdit, recordPath, staff, type RecordDetail } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { DataTable, WIDE, rowClick } from "./DataTable";
import { ROW_CHOICES, setRows, useMenuState } from "./menuState";
import { Picker } from "./Picker";
import { Badge, Crumbs, ErrorNote, Labelled, Loading, Pager, Popup, ReasonAction, inputClass, useRecordTitle } from "./parts";
import { shownText } from "./RecordView";
import { waitedFor } from "./UnverifiedQueue";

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
const BLOCK = 200;
/** An offset no list reaches: the API then answers only the total. */
const PAST_THE_END = 9_999_999;
type ReportPage = { reports: Report[]; total: number };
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
const STATES: Record<string, string> = { received: "New", checked: "Checked", closed: "Closed" };
const SENDER_ROLES: Record<string, string> = { representative: "the representative", authorised_person: "a person authorised by them", party_office: "the party office" };
const DELIVERY: Record<string, { label: string; tone: "ok" | "warn" | "muted" | "bad" }> = {
  sent: { label: "Emailed", tone: "ok" },
  failed: { label: "Email failed", tone: "bad" },
  sending: { label: "Sending…", tone: "muted" },
  pending: { label: "Waiting to send", tone: "muted" },
  no_email: { label: "Not emailed: no address", tone: "warn" },
};
/** What each way of closing does (§36): the first two put a dated note on the record's public page. */
const RESOLUTIONS: Record<string, { name: string; effect: string }> = {
  corrected: { name: "Corrected", effect: "The record was fixed. Adds a public note to its page." },
  explained: { name: "Explained", effect: "The record stays as it is. Adds a public note to its page." },
  answered: { name: "Answered", effect: "A reply was sent. Nothing public." },
  rejected: { name: "Rejected", effect: "Spam, abuse or not for us. Nothing public." },
};
const PUBLIC = new Set(["corrected", "explained"]);

const label = (map: Record<string, string>, code: string | null) => (code ? (map[code] ?? code) : "");
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "–");
const ago = (iso: string) => {
  const days = waitedFor(iso, Date.now());
  return days === "Today" ? days : `${days} ago`;
};
/** The message text: a text map (`{"en": …}`), plain text for older reports. */
const text = (d: Report["description"]) => (typeof d === "string" ? d : Object.values(d ?? {}).filter(Boolean).join("\n\n"));
const stateTone = (s: string) => (s === "received" ? "warn" : s === "checked" ? "ok" : "muted");
const num = (n: number) => n.toLocaleString("en-IN");

type Filters = { state: string; type: string; offset: number };
const href = ({ state, type, offset }: Filters, ref?: string) => {
  const q = new URLSearchParams({ ...(state && { state }), ...(type && { type }), ...(offset && { offset: String(offset) }), ...(ref && { ref }) });
  return `/admin/reports${q.size ? `?${q}` : ""}`;
};
const listPath = ({ state, type, offset }: Filters) => `reports?${new URLSearchParams({ ...(state && { state }), ...(type && { type }), offset: String(offset) })}`;

/** Where a page of `size` rows sits inside the blocks of 200 the API sends: which block to ask for, and the first row in it. */
export function pageAt(offset: number, size: number): { page: number; block: number; from: number } {
  const start = Math.floor(offset / size) * size;
  const block = Math.floor(start / BLOCK) * BLOCK;
  return { page: start / size + 1, block, from: start - block };
}

/** The edits that may have fixed a reported record: they replaced an earlier value after the message came in, newest first. */
export function correctingEdits(record: RecordDetail, receivedAt: string | null): { claimId: string; field: RecordDetail["fields"][number]; value: unknown; at: string }[] {
  const since = receivedAt ? Date.parse(receivedAt) : 0;
  return record.fields
    .flatMap((field) => {
      const first = Math.min(...field.history.map((h) => h.chain_seq));
      return field.history.filter((h) => h.chain_seq > first && Date.parse(h.recorded_at) >= since).map((h) => ({ claimId: h.claim_id, field, value: h.value, at: h.recorded_at }));
    })
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

/**
 * Readers' messages (§36): comments on works, error reports and rights of reply sent from the public site. Private:
 * only staff read them here (every role may read; editors and admins reply, check and close). A reply is emailed to
 * the reader's verified address; nothing here is shown on the public site, except the dated note of a report closed
 * as corrected or explained.
 */
export function ReaderFeedback({ filters, reference }: { filters: Filters; reference?: string }) {
  return reference ? <ReportDetail reference={reference} back={href(filters)} /> : <ReportList filters={filters} />;
}

/** The status buttons, each with its count (an offset past the end answers the total and no messages). */
function StateTabs({ filters }: { filters: Filters }) {
  const codes = ["", ...Object.keys(STATES)];
  const counts = useQueries({
    queries: codes.map((state) => ({
      queryKey: ["staff", "reports", "count", state, filters.type],
      queryFn: () => staff<ReportPage>(listPath({ state, type: filters.type, offset: PAST_THE_END })),
    })),
  });
  return (
    <nav aria-label="Status">
      <ul className="flex flex-wrap gap-2">
        {codes.map((code, i) => {
          const current = code === filters.state;
          const count = counts[i].data?.total;
          return (
            <li key={code}>
              <Link
                href={href({ ...filters, state: code, offset: 0 })}
                aria-current={current ? "page" : undefined}
                className={cn("inline-flex h-10 items-center gap-2 rounded-full border-2 border-border px-4 text-note font-bold whitespace-nowrap", current ? "bg-primary text-primary-foreground" : "bg-card hover:bg-accent")}
              >
                {code ? STATES[code] : "All"}
                {count !== undefined && <span className={cn("font-normal tabular-nums", !current && "text-muted-foreground")}>{num(count)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function ReportList({ filters }: { filters: Filters }) {
  const router = useRouter();
  const { rows: size } = useMenuState();
  /** The size just chosen: the pager asks for the page in the same click, before this draws again. */
  const nextSize = useRef<number | null>(null);
  const { page, block, from } = pageAt(filters.offset, size);
  const list = useQuery({
    queryKey: ["staff", "reports", filters.state, filters.type, block],
    queryFn: () => staff<ReportPage>(listPath({ ...filters, offset: block })),
  });
  const total = list.data?.total ?? 0;
  const shown = list.data?.reports.slice(from, from + size) ?? [];
  const filtered = !!(filters.state || filters.type);
  // The last message of a page was closed, or an old link: go to the last page there is.
  const past = list.data && total > 0 && shown.length === 0 ? href({ ...filters, offset: pageAt(total - 1, size).block + pageAt(total - 1, size).from }) : null;
  useEffect(() => {
    if (past) router.replace(past);
  }, [past, router]);

  return (
    <section className="flex flex-col gap-5">
      <div>
        <Crumbs items={[{ label: "Reader feedback" }]} />
        <h1 className="mt-1 text-district-name">Reader feedback</h1>
        <p className="text-note text-muted-foreground">Private messages from the public site. Only staff see them, and replies go to the reader by email.</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StateTabs filters={filters} />
        <Picker
          label="Type of message"
          pill
          value={filters.type}
          onChange={(type) => router.push(href({ ...filters, offset: 0, type }))}
          options={[{ value: "", label: "Every type" }, ...Object.entries(TYPES).map(([value, name]) => ({ value, label: name }))]}
        />
      </div>
      {list.isPending && <Loading />}
      <ErrorNote error={list.error} />
      {list.data && total === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-md border-2 border-border bg-card px-5 py-12 text-center">
          <InboxIcon aria-hidden className="size-8 text-muted-foreground" />
          <p className="text-brand">{filtered ? "No messages match" : "No messages yet"}</p>
          <p className="text-note text-muted-foreground">{filtered ? "Try another status or type." : "Messages readers send from the public site appear here."}</p>
          {filtered && (
            <Button asChild variant="outline" size="back" className="mt-2 h-10 px-4">
              <Link href="/admin/reports">Show all messages</Link>
            </Button>
          )}
        </div>
      )}
      {shown.length > 0 && (
        <DataTable
          footer={
            <Pager
              page={page}
              size={size}
              shown={shown.length}
              total={total}
              noun={total === 1 ? "message" : "messages"}
              sizes={ROW_CHOICES}
              onSize={(n) => {
                nextSize.current = n;
                setRows(n);
              }}
              onPage={(p) => {
                router.push(href({ ...filters, offset: (p - 1) * (nextSize.current ?? size) }));
                nextSize.current = null;
              }}
            />
          }
        >
          <thead>
            <tr>
              <th scope="col">Message</th>
              <th scope="col">Status</th>
              <th scope="col" className={WIDE}>
                Replies
              </th>
              <th scope="col" className={WIDE}>
                Received
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const failed = r.replies.some((x) => x.delivery === "failed");
              const received = r.received_at ? ago(r.received_at) : "–";
              return (
                <tr key={r.reference} className="cursor-pointer" onClick={rowClick(() => router.push(href(filters, r.reference)))}>
                  <td>
                    <Link href={href(filters, r.reference)} className="line-clamp-2 font-bold break-words underline-offset-4 hover:underline">
                      {text(r.description) || "No text"}
                    </Link>
                    <span className="mt-0.5 block text-row-meta break-words text-muted-foreground">
                      {label(TYPES, r.type)}
                      {r.issue && ` · ${label(ISSUES, r.issue)}`}
                      {r.sender?.email && ` · ${r.sender.email}`}
                      <span className="md:hidden"> · {received}</span>
                    </span>
                  </td>
                  <td>
                    <span className="flex flex-col items-start gap-1">
                      <Badge tone={stateTone(r.state)}>{label(STATES, r.state)}</Badge>
                      {failed && (
                        <span className="md:hidden">
                          <Badge tone="bad">Email failed</Badge>
                        </span>
                      )}
                    </span>
                  </td>
                  <td className={cn(WIDE, "whitespace-nowrap text-muted-foreground")}>
                    <span className="flex items-center gap-2">
                      {r.replies.length === 0 ? "No reply" : `${r.replies.length} ${r.replies.length === 1 ? "reply" : "replies"}`}
                      {failed && <Badge tone="bad">Email failed</Badge>}
                    </span>
                  </td>
                  <td className={cn(WIDE, "whitespace-nowrap text-muted-foreground")} title={when(r.received_at)}>
                    {received}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      )}
    </section>
  );
}

/** The record a message is about, by name. */
function AboutRecord({ id }: { id: string }) {
  const title = useRecordTitle(id);
  return (
    <Link href={`/admin/record?id=${encodeURIComponent(id)}`} title={id} className="font-bold break-words underline underline-offset-4">
      {title ?? "Open the record"}
    </Link>
  );
}

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-row-meta text-muted-foreground">{name}</dt>
      <dd className="flex flex-col items-start gap-1 break-words">{children}</dd>
    </div>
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
        <h1 className="mt-1 flex flex-wrap items-center gap-3 text-district-name">
          {r ? label(TYPES, r.type) : reference}
          {r && <Badge tone={stateTone(r.state)}>{label(STATES, r.state)}</Badge>}
        </h1>
        {r && (
          <p className="text-note text-muted-foreground">
            {reference}
            {r.issue && ` · ${label(ISSUES, r.issue)}`}
          </p>
        )}
      </div>
      {report.isPending && <Loading />}
      <ErrorNote error={report.error} />
      {r && (
        <div className="grid items-start gap-5 desk:grid-cols-[minmax(0,1fr)_20rem]">
          <section aria-label="Conversation" className="flex min-w-0 flex-col gap-4 rounded-md border-2 border-border bg-card p-5">
            <div className="flex flex-col gap-2 md:mr-10">
              <p className="flex flex-wrap items-center gap-x-2 text-row-meta">
                <span className="font-bold">{r.sender?.email ?? "Reader"}</span>
                <span className="text-muted-foreground">{when(r.received_at)}</span>
              </p>
              <p className="rounded-md border-2 border-border bg-background p-4 text-body break-words whitespace-pre-wrap">{text(r.description) || "No text"}</p>
            </div>
            {r.replies.map((x) => (
              <ReplyItem key={x.id} reference={r.reference} reply={x} canResend={editor} onDone={refresh} />
            ))}
            {r.replies.length === 0 && <p className="text-note text-muted-foreground">No reply yet.</p>}
            {editor && <ReplyForm report={r} onDone={refresh} />}
          </section>

          <div className="flex min-w-0 flex-col gap-5">
            <ReportActions report={r} editor={editor} onDone={refresh} />
            <section aria-labelledby="report-details" className="rounded-md border-2 border-border bg-card p-5">
              <h2 id="report-details" className="text-brand">
                Details
              </h2>
              <dl className="mt-3 flex flex-col gap-3 text-note">
                {r.record_id && (
                  <Fact name="About">
                    <AboutRecord id={r.record_id} />
                  </Fact>
                )}
                <Fact name="From">
                  {r.sender ? (
                    <>
                      <span className="max-w-full">{r.sender.email ?? "No email address"}</span>
                      {r.sender.says_they_are && (
                        <span className="w-full rounded-md bg-verify p-3">
                          Says they are {label(SENDER_ROLES, r.sender.says_they_are)}. <strong>Nobody has checked this:</strong> confirm who it is before acting.
                        </span>
                      )}
                      {r.sender.blocked && <Badge tone="bad">Blocked</Badge>}
                      {r.sender.deleted && <span className="text-muted-foreground">Account deleted</span>}
                    </>
                  ) : (
                    <span>Sent without an account</span>
                  )}
                </Fact>
                {r.page_path && (
                  <Fact name="Sent from">
                    {r.page_path.startsWith("/") && !r.page_path.startsWith("//") ? (
                      <a href={r.page_path} target="_blank" rel="noreferrer" className="break-all underline underline-offset-4">
                        {r.page_path}
                      </a>
                    ) : (
                      <span className="break-all">{r.page_path}</span>
                    )}
                  </Fact>
                )}
                {r.suggested_url && (
                  <Fact name="Link the reader gave">
                    {/* A link the reader typed: opened without our address or a window handle. */}
                    <a href={r.suggested_url} target="_blank" rel="noreferrer noopener nofollow" className="break-all underline underline-offset-4">
                      {r.suggested_url}
                    </a>
                  </Fact>
                )}
                {r.sources.length > 0 && (
                  <Fact name="Documents kept">
                    {r.sources.map((s) => (
                      <a key={s.id} href={`/source/${encodeURIComponent(s.source ?? s.id)}`} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                        {s.title ?? s.id}
                      </a>
                    ))}
                  </Fact>
                )}
              </dl>
            </section>
          </div>
        </div>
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
    <div className="flex flex-col gap-2 rounded-md bg-secondary p-4 text-note md:ml-10">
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
  if (!report.sender) return <p className="text-note text-muted-foreground">No reply can be sent: this message came without an account.</p>;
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
      className="flex flex-col gap-3 border-t-2 border-line pt-4"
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
          Ready to send. Read it once more: nothing goes out until you press Send by email.
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" className="h-10 gap-2 px-5 text-note" disabled={busy || !draft.trim()}>
          {previewed && <SendIcon className="size-4" />}
          {busy ? (previewed ? "Sending…" : "Checking…") : previewed ? "Send by email" : "Preview reply"}
        </Button>
        {previewed && (
          <Button type="button" variant="outline" className="h-10 px-5 text-note" disabled={busy} onClick={() => setPreviewed(false)}>
            Edit
          </Button>
        )}
      </div>
    </form>
  );
}

/** Which edit fixed the record: picked from its history, or typed when the message names no record. */
function CorrectingEdit({ report, value, onChange }: { report: Report; value: string; onChange: (claimId: string) => void }) {
  const record = useQuery({
    queryKey: ["staff", "record", report.record_id],
    enabled: !!report.record_id,
    retry: false,
    queryFn: () => staff<RecordDetail>(recordPath(report.record_id!)),
  });
  if (!report.record_id || record.error)
    return (
      <Labelled id="close-claim" label="Claim ID of the correcting edit" hint="The edit that fixed the record, made after this message came in: copy its claim ID from the record's history.">
        <input id="close-claim" className={inputClass} value={value} onChange={(e) => onChange(e.target.value)} />
      </Labelled>
    );
  if (!record.data) return <Loading />;
  const edits = correctingEdits(record.data, report.received_at);
  if (edits.length === 0)
    return (
      <p className="rounded-md bg-verify p-3 text-note">
        The record has not been edited since this message came in.{" "}
        <Link href={`/admin/record?id=${encodeURIComponent(report.record_id)}`} className="font-bold underline underline-offset-4">
          Open the record
        </Link>{" "}
        and fix it first.
      </p>
    );
  return (
    <Labelled id="close-claim" label="Which edit fixed it?" hint="Edits made to the record since this message came in.">
      <Picker id="close-claim" value={value} onChange={onChange} options={edits.map((e) => ({ value: e.claimId, label: `${e.field.label}: ${shownText(e.field, e.value)}`, hint: when(e.at) }))} />
    </Labelled>
  );
}

const NEXT_STEP: Record<string, string> = {
  received: "Read it and compare it with the record, then mark it as checked.",
  checked: "Someone has checked it. Reply if needed, then close it.",
};

/** Check (received → checked) and close, each in a pop-up with a reason, a preview and a confirmation (ReasonAction). */
function ReportActions({ report, editor, onDone }: { report: Report; editor: boolean; onDone: () => Promise<void> }) {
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
    ...(resolution === "explained" && !report.record_id && recordId.trim() && { record_id: recordId.trim() }),
  });
  const show = (what: "check" | "close" | null) => (setOpen(what), setError(null));

  const submit = async (body: object, action: string) => {
    setBusy(true);
    setError(null);
    try {
      await staff(path(action), { method: "POST", body });
      toast.success(action === "check" ? "Marked as checked." : "Message closed.");
      setOpen(null);
      await onDone();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  if (report.state === "closed")
    return (
      <section aria-labelledby="report-next" className="rounded-md border-2 border-border bg-card p-5 text-note">
        <h2 id="report-next" className="text-brand">
          Closed
        </h2>
        <p className="mt-1">
          <strong>{report.resolution ? (RESOLUTIONS[report.resolution]?.name ?? report.resolution) : "No outcome recorded"}</strong>
          {report.resolution && RESOLUTIONS[report.resolution] && `: ${RESOLUTIONS[report.resolution].effect}`}
        </p>
        <p className="mt-1 text-row-meta text-muted-foreground">{when(report.closed_at)}</p>
      </section>
    );

  return (
    <section aria-labelledby="report-next" className="rounded-md border-2 border-border bg-card p-5">
      <h2 id="report-next" className="text-brand">
        Next step
      </h2>
      <p className="mt-1 text-note text-muted-foreground">{editor ? NEXT_STEP[report.state] : "Replying, checking and closing are for editors and admins."}</p>
      {editor && (
        <div className="mt-4 flex flex-col gap-2">
          {report.state === "received" && (
            <Button type="button" className="h-10 gap-2 px-4 text-note" onClick={() => show("check")}>
              <CheckIcon className="size-4" />
              Mark as checked
            </Button>
          )}
          <Button type="button" variant={report.state === "received" ? "outline" : "default"} className="h-10 gap-2 px-4 text-note" onClick={() => show("close")}>
            <ArchiveIcon className="size-4" />
            Close message
          </Button>
        </div>
      )}
      {open === "check" && (
        <Popup title="Mark as checked" description="You have read this message and compared it with the record." busy={busy} onClose={() => show(null)}>
          <ReasonAction
            label="Mark as checked"
            busyLabel="Saving…"
            effect="The message moves from New to Checked."
            onPreview={(reason) => staff(path("check"), { method: "POST", body: { reason }, check: true })}
            onSubmit={(reason) => void submit({ reason }, "check")}
            error={error}
            busy={busy}
            onCancel={() => show(null)}
          />
        </Popup>
      )}
      {open === "close" && (
        <Popup title="Close message" description="Choose how it ends. A closed message cannot be reopened." busy={busy} onClose={() => show(null)}>
          <fieldset className="flex flex-col gap-2">
            <legend className="sr-only">How it ends</legend>
            {choices.map((k) => {
              const replyFirst = k === "answered" && report.replies.length === 0;
              return (
                <label key={k} className={cn("flex items-start gap-3 rounded-md border-2 p-3 text-note", replyFirst ? "border-line text-muted-foreground" : "cursor-pointer hover:bg-background", !replyFirst && (resolution === k ? "border-foreground bg-secondary" : "border-border"))}>
                  <input type="radio" name="close-resolution" className="mt-0.5 size-4 accent-foreground" checked={resolution === k} disabled={replyFirst} onChange={() => setResolution(k)} />
                  <span>
                    <span className="block font-bold">{RESOLUTIONS[k].name}</span>
                    {replyFirst ? "Send a reply first." : RESOLUTIONS[k].effect}
                  </span>
                </label>
              );
            })}
          </fieldset>
          {resolution === "corrected" && <CorrectingEdit report={report} value={claimId} onChange={setClaimId} />}
          {resolution === "explained" && !report.record_id && (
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
          {resolution ? (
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
              onCancel={() => show(null)}
            />
          ) : (
            <Button type="button" variant="outline" className="self-start" onClick={() => show(null)}>
              Cancel
            </Button>
          )}
        </Popup>
      )}
    </section>
  );
}
