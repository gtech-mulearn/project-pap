"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";
import { canVerify, staff } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { categorise, kindLabel } from "./catalogue";
import { Crumbs, ErrorNote, Labelled, Loading, inputClass, useKinds } from "./parts";

type Queue = { more: boolean; records: { id: string; kind: string; unverified: number; waiting_since: string }[] };

/** POST /verify (§30, A28): what was (or would be) verified, and the records skipped with the reason. */
type VerifyAnswer = {
  check: boolean;
  verified_records: number;
  verified_values: number;
  already_verified_values: number;
  skipped_records: number;
  more: boolean;
  /** No `kind`: the server answers only id, reason and message. */
  skipped: { id: string; reason: string; message: string }[];
};

const LIMIT = 200;
/** The most POST /verify takes at once. */
const VERIFY_MAX = 500;

/** The checker's work queue (GET /unverified?kind=&limit=, §30): records still showing ?, longest waiting first. */
export function UnverifiedQueue({ kind }: { kind: string }) {
  const router = useRouter();
  const me = useMe();
  const kinds = useKinds();
  const queryClient = useQueryClient();
  const queue = useQuery({
    queryKey: ["staff", "unverified", kind],
    queryFn: () => staff<Queue>(`unverified?limit=${LIMIT}${kind ? `&kind=${encodeURIComponent(kind)}` : ""}`),
  });
  const label = (code: string) => kindLabel(kinds.data, code);
  const checker = canVerify(me);

  const [ticked, setTicked] = useState<Set<string>>(new Set());
  /** What the preview was for: the ticked records, or every record still showing ? (of this kind). */
  const [target, setTarget] = useState<"items" | "all" | null>(null);
  const [preview, setPreview] = useState<VerifyAnswer | null>(null);
  const [result, setResult] = useState<VerifyAnswer | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const toggle = (id: string, on: boolean) => {
    const next = new Set(ticked);
    if (on) next.add(id);
    else next.delete(id);
    setTicked(next);
    setPreview(null);
  };

  const send = async (what: "items" | "all", check: boolean) => {
    setBusy(true);
    setError(null);
    if (check) setResult(null);
    try {
      const body = what === "items" ? { items: [...ticked].map((id) => ({ id })) } : { all: kind ? { kind } : {} };
      const answer = await staff<VerifyAnswer>("verify", { method: "POST", body, check });
      if (check) {
        setTarget(what);
        setPreview(answer);
      } else {
        setPreview(null);
        setTarget(null);
        setTicked(new Set());
        setResult(answer);
        await queryClient.invalidateQueries({ queryKey: ["staff", "unverified"] });
      }
    } catch (e) {
      setPreview(null);
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <div>
        <Crumbs items={[{ label: "To verify" }]} />
        <h1 className="text-section-title font-bold">To verify</h1>
        <p className="text-note text-muted-foreground">Records with values showing a ?, longest waiting first. Open one to check its values against their sources.</p>
      </div>
      <div className="max-w-xs">
        <Labelled id="queue-kind" label="Kind">
          <select
            id="queue-kind"
            className={inputClass}
            value={kind}
            onChange={(e) => {
              setTicked(new Set());
              setPreview(null);
              router.push(e.target.value ? `/admin/queue?kind=${encodeURIComponent(e.target.value)}` : "/admin/queue");
            }}
          >
            <option value="">Every kind</option>
            {kinds.data &&
              categorise(kinds.data).map((c) => (
                <optgroup key={c.id} label={c.title}>
                  {c.kinds.map((k) => (
                    <option key={k.kind} value={k.kind}>
                      {k.label}
                    </option>
                  ))}
                </optgroup>
              ))}
          </select>
        </Labelled>
      </div>

      {result && <VerifyReport answer={result} />}
      <ErrorNote error={error} />
      {queue.isPending && <Loading />}
      <ErrorNote error={queue.error} />
      {queue.data && queue.data.records.length === 0 && <p className="text-note">Nothing is waiting: every value is verified.</p>}
      {queue.data && queue.data.records.length > 0 && (
        <>
          {checker && (
            <div className="flex flex-col gap-3 rounded-md border-2 border-border bg-card p-4">
              <p className="text-note">
                Verify many records at once: only after checking their values against the cited sources. Every value shown on a record is verified. You see what will be verified
                before anything is saved.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" disabled={busy || ticked.size === 0 || ticked.size > VERIFY_MAX} onClick={() => void send("items", true)}>
                  {`Preview: verify ${ticked.size} selected`}
                </Button>
                <Button type="button" variant="outline" disabled={busy} onClick={() => void send("all", true)}>
                  {kind ? `Preview: verify every ${label(kind).toLowerCase()} waiting` : "Preview: verify every record waiting"}
                </Button>
              </div>
              {preview && target && (
                <section aria-label="Preview" className="flex flex-col gap-2 rounded-md border-2 border-foreground p-3 text-note">
                  <p className="font-bold">Preview: nothing is saved yet.</p>
                  <VerifyReport answer={preview} />
                  <div className="flex gap-2">
                    <Button type="button" disabled={busy || preview.verified_records === 0} onClick={() => void send(target, false)}>
                      {busy ? "Verifying…" : `Confirm: verify ${preview.verified_records} ${preview.verified_records === 1 ? "record" : "records"}`}
                    </Button>
                    <Button type="button" variant="outline" disabled={busy} onClick={() => setPreview(null)}>
                      Cancel
                    </Button>
                  </div>
                </section>
              )}
            </div>
          )}
          <ul className="flex flex-col divide-y-2 divide-border rounded-md border-2 border-border bg-card">
            {queue.data.records.map((r) => (
              <li key={r.id} className="flex items-center gap-2 hover:bg-accent">
                {checker && (
                  <input
                    type="checkbox"
                    className="ml-3"
                    aria-label={`Select ${label(r.kind)} ${r.id}`}
                    checked={ticked.has(r.id)}
                    onChange={(e) => toggle(r.id, e.target.checked)}
                  />
                )}
                <Link href={`/admin/record?id=${encodeURIComponent(r.id)}`} className="flex flex-1 flex-wrap items-center gap-2 p-3">
                  <span className="font-bold">{label(r.kind)}</span>
                  <code className="text-row-meta break-all text-muted-foreground">{r.id}</code>
                  <span className="text-row-meta">
                    ? {r.unverified} · waiting since {r.waiting_since.slice(0, 10)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {queue.data.more && <p className="text-row-meta text-muted-foreground">Showing the {LIMIT} longest waiting; verify these to see more.</p>}
        </>
      )}
    </section>
  );
}

/** A bulk verify's counts and the records skipped, each with the server's reason. */
function VerifyReport({ answer }: { answer: VerifyAnswer }) {
  const done = !answer.check;
  return (
    <div role="status" className="flex flex-col gap-1 text-note">
      <p className={done ? "font-bold" : undefined}>
        {done ? "Verified" : "Will verify"}: {answer.verified_values} {answer.verified_values === 1 ? "value" : "values"} on {answer.verified_records}{" "}
        {answer.verified_records === 1 ? "record" : "records"}
        {answer.already_verified_values > 0 && ` (${answer.already_verified_values} already verified)`}.
        {answer.more && ` More records are waiting: at most ${VERIFY_MAX} are done at once.`}
      </p>
      {answer.skipped.length > 0 && (
        <>
          <p className="font-bold">
            {done ? "Skipped" : "Will be skipped"} ({answer.skipped_records}):
          </p>
          <ul className="max-h-64 list-disc overflow-y-auto pl-5">
            {answer.skipped.map((s) => (
              <li key={s.id}>
                <Link href={`/admin/record?id=${encodeURIComponent(s.id)}`} className="underline">
                  {s.id}
                </Link>
                : {s.message}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
