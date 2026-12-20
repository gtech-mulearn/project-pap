"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";
import { canEdit, canUpload, canVerify, staff } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { categorise, kindLabel } from "./catalogue";
import { ErrorNote, Labelled, Loading, inputClass, useKinds } from "./parts";

type Queue = { more: boolean; records: { id: string; kind: string }[] };

/** How many queued records the dashboard reads (GET /unverified caps its answer; `more` says there are others). */
const QUEUE_LIMIT = 200;

/**
 * The console's home: what the person's roles allow, records waiting for a checker (GET /unverified), a quick find,
 * and every kind by group. The API has no call that lists or counts all records of a kind, so records are found by
 * searching, and the only figures shown are the queue's.
 */
export function Dashboard() {
  const me = useMe();
  const kinds = useKinds();
  const queue = useQuery({ queryKey: ["staff", "unverified", "dashboard"], queryFn: () => staff<Queue>(`unverified?limit=${QUEUE_LIMIT}`) });

  const can = [
    { ok: true, text: "Find and open any record, with each value's source, history and verification" },
    { ok: canEdit(me), text: "Add records, correct values, clear optional values, withdraw and restore records", role: "editor" },
    { ok: canVerify(me), text: "Verify values against their sources", role: "checker", href: "/admin/queue" },
    { ok: canUpload(me), text: "Check and upload filled data sheets", role: "extractor", href: "/admin/upload" },
  ];

  const waiting = new Map<string, number>();
  for (const r of queue.data?.records ?? []) waiting.set(r.kind, (waiting.get(r.kind) ?? 0) + 1);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-section-title font-bold">Dashboard</h1>
        <p className="text-note text-muted-foreground">Signed in as {me.display_name}. Saved values go live at once with a ? until a checker verifies them.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="flex flex-col gap-2 rounded-md border-2 border-border bg-card p-4">
          <h2 className="text-row-title font-bold">What you can do</h2>
          <ul className="flex flex-col gap-1.5 text-note">
            {can.map((c) => (
              <li key={c.text} className={c.ok ? "" : "text-muted-foreground"}>
                <span aria-hidden="true">{c.ok ? "✓ " : "– "}</span>
                {c.ok && c.href ? (
                  <Link href={c.href} className="underline underline-offset-4">
                    {c.text}
                  </Link>
                ) : (
                  c.text
                )}
                {!c.ok && c.role && <span className="text-row-meta"> (needs the {c.role} role)</span>}
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-2 rounded-md border-2 border-border bg-card p-4">
          <h2 className="text-row-title font-bold">Waiting for a checker</h2>
          {queue.isPending && <Loading />}
          <ErrorNote error={queue.error} />
          {queue.data && queue.data.records.length === 0 && <p className="text-note">Nothing is waiting: every value is verified.</p>}
          {queue.data && queue.data.records.length > 0 && (
            <>
              <p className="text-note">
                <strong>
                  {queue.data.records.length}
                  {queue.data.more && "+"}
                </strong>{" "}
                records have values showing a ?.
              </p>
              <ul className="flex flex-wrap gap-2">
                {[...waiting]
                  .sort((a, b) => b[1] - a[1])
                  .map(([code, n]) => (
                    <li key={code}>
                      <Link
                        href={canVerify(me) ? `/admin/queue?kind=${encodeURIComponent(code)}` : `/admin?kind=${encodeURIComponent(code)}`}
                        className="inline-flex rounded-full border-2 border-border px-2.5 py-0.5 text-row-meta hover:bg-accent"
                      >
                        {kindLabel(kinds.data, code)} · {n}
                      </Link>
                    </li>
                  ))}
              </ul>
              {queue.data.more && <p className="text-row-meta text-muted-foreground">Counted from the {QUEUE_LIMIT} longest waiting; there are more.</p>}
            </>
          )}
        </section>
      </div>

      <QuickFind />

      <section className="flex flex-col gap-3">
        <h2 className="text-panel-title font-bold">Records by group</h2>
        <p className="text-note text-muted-foreground">
          The staff API has no list of all records of a kind: open a kind, then search by name or title (2 or more letters).
        </p>
        {kinds.isPending && <Loading />}
        <ErrorNote error={kinds.error} />
        {kinds.data && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {categorise(kinds.data).map((c) => (
              <section key={c.id} className="flex flex-col gap-2 rounded-md border-2 border-border bg-card p-4">
                <h3 className="text-row-title font-bold">{c.title}</h3>
                <p className="text-row-meta text-muted-foreground">{c.blurb}</p>
                <ul className="flex flex-col gap-0.5 text-note">
                  {c.kinds.map((k) => (
                    <li key={k.kind}>
                      <Link href={`/admin?kind=${encodeURIComponent(k.kind)}`} className="underline-offset-4 hover:underline">
                        {k.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/** Kind + text → that kind's page with the search run (GET /kinds/{kind}/records?q=). */
function QuickFind() {
  const router = useRouter();
  const kinds = useKinds();
  const [kind, setKind] = useState("");
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string>();
  return (
    <section className="flex flex-col gap-3 rounded-md border-2 border-border bg-card p-4">
      <h2 className="text-row-title font-bold">Find a record</h2>
      <form
        noValidate
        className="grid gap-3 md:grid-cols-[16rem_1fr_auto] md:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          if (!kind) return setProblem("Choose what kind of record to look for.");
          if (text.trim().length < 2) return setProblem("Type at least 2 letters of a name or title.");
          router.push(`/admin?${new URLSearchParams({ kind, q: text.trim() })}`);
        }}
      >
        <Labelled id="find-kind" label="Kind of record">
          <select id="find-kind" className={inputClass} value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">Choose…</option>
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
        <Labelled id="find-q" label="Name or title">
          <input id="find-q" className={inputClass} placeholder="Ernakulam" value={text} onChange={(e) => setText(e.target.value)} />
        </Labelled>
        <Button type="submit">Find</Button>
      </form>
      {problem && (
        <p role="alert" className="text-note text-destructive">
          {problem}
        </p>
      )}
    </section>
  );
}
