"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { staff } from "@/lib/staff/client";
import { categorise, kindLabel } from "./catalogue";
import { ErrorNote, Labelled, Loading, inputClass, useKinds } from "./parts";

type Queue = { more: boolean; records: { id: string; kind: string; unverified: number; waiting_since: string }[] };

const LIMIT = 200;

/** The checker's work queue (GET /unverified?kind=&limit=, §30): records still showing ?, longest waiting first. */
export function UnverifiedQueue({ kind }: { kind: string }) {
  const router = useRouter();
  const kinds = useKinds();
  const queue = useQuery({
    queryKey: ["staff", "unverified", kind],
    queryFn: () => staff<Queue>(`unverified?limit=${LIMIT}${kind ? `&kind=${encodeURIComponent(kind)}` : ""}`),
  });
  const label = (code: string) => kindLabel(kinds.data, code);

  return (
    <section className="flex flex-col gap-5">
      <div>
        <h1 className="text-section-title font-bold">To verify</h1>
        <p className="text-note text-muted-foreground">Records with values showing a ?, longest waiting first. Open one to check its values against their sources.</p>
      </div>
      <div className="max-w-xs">
        <Labelled id="queue-kind" label="Kind">
          <select id="queue-kind" className={inputClass} value={kind} onChange={(e) => router.push(e.target.value ? `/admin/queue?kind=${encodeURIComponent(e.target.value)}` : "/admin/queue")}>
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
      {queue.isPending && <Loading />}
      <ErrorNote error={queue.error} />
      {queue.data && queue.data.records.length === 0 && <p className="text-note">Nothing is waiting: every value is verified.</p>}
      {queue.data && queue.data.records.length > 0 && (
        <>
          <ul className="flex flex-col divide-y-2 divide-border rounded-md border-2 border-border bg-card">
            {queue.data.records.map((r) => (
              <li key={r.id}>
                <Link href={`/admin/record?id=${encodeURIComponent(r.id)}`} className="flex flex-wrap items-center gap-2 p-3 hover:bg-accent">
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
