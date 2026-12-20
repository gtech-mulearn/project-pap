"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui";
import { canEdit, canVerify, staff } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { categoryOf, splitLabel } from "./catalogue";
import { Badge, ErrorNote, Labelled, Loading, inputClass, useKinds } from "./parts";

type Found = { id: string; title: string | null; withdrawn: boolean };

/**
 * One kind's page: search its records by the text shown (GET /kinds/{kind}/records?q=, 2+ letters; withdrawn records
 * are found too, so they can be restored) and add one (editors, kinds with `can_create`). The field list is shown only
 * inside the add and edit forms (admin notes N24). The API has no call that lists every record of a kind yet (A19), so
 * the page starts with a search, not a table.
 */
export function RecordFinder({ kind, q }: { kind: string; q: string }) {
  const me = useMe();
  const router = useRouter();
  const kinds = useKinds();
  const [text, setText] = useState(q);
  const [problem, setProblem] = useState<string | null>(null);
  const query = q.trim();

  const found = useQuery({
    queryKey: ["staff", "search", kind, query],
    enabled: query.length >= 2,
    queryFn: async () => (await staff<{ records: Found[] }>(`kinds/${encodeURIComponent(kind)}/records?q=${encodeURIComponent(query)}`)).records,
  });

  if (kinds.isPending) return <Loading />;
  if (kinds.error) return <ErrorNote error={kinds.error} />;
  const spec = kinds.data.find((k) => k.kind === kind);
  if (!spec) {
    return (
      <p className="text-note">
        There is no record kind “{kind}”. <Link href="/admin" className="underline">Back to the dashboard</Link>
      </p>
    );
  }
  const group = categoryOf(kind);
  const { name, note } = splitLabel(spec.label);
  const label = name.toLowerCase();

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-row-meta text-muted-foreground">
          <Link href="/admin" className="underline-offset-4 hover:underline">
            Dashboard
          </Link>
          {group && ` › ${group.title}`}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-section-title font-bold">{name}</h1>
            {note && <p className="text-note text-muted-foreground">{note.charAt(0).toUpperCase() + note.slice(1)}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {canVerify(me) && (
              <Link href={`/admin/queue?kind=${encodeURIComponent(kind)}`} className={buttonVariants({ variant: "outline" })}>
                To verify
              </Link>
            )}
            {canEdit(me) && spec.can_create && (
              <Link href={`/admin/new?kind=${encodeURIComponent(kind)}`} className={buttonVariants()}>
                + Add {label}
              </Link>
            )}
          </div>
        </div>
        {!spec.can_create && <p className="text-note text-muted-foreground">These records cannot be added here: they are uploaded or come from the loaders. They can still be found, corrected and verified.</p>}
        {spec.can_create && !canEdit(me) && <p className="text-note text-muted-foreground">Adding and correcting records needs the editor role.</p>}
      </div>

      <form
        className="flex flex-col gap-2 rounded-md border-2 border-border bg-card p-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim().length < 2) return setProblem("Type at least 2 letters.");
          setProblem(null);
          router.push(`/admin?${new URLSearchParams({ kind, q: text.trim() })}`);
        }}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Labelled id="q" label={`Search ${label}`} hint="Type at least 2 letters of the name or title shown. Withdrawn records are included, so they can be restored." error={problem ?? undefined}>
              <input id="q" type="search" className={inputClass} placeholder="Ernakulam" value={text} aria-invalid={!!problem} onChange={(e) => setText(e.target.value)} />
            </Labelled>
          </div>
          <Button type="submit" className="sm:mb-7">
            Search
          </Button>
        </div>
      </form>

      {!query && (
        <p className="text-note text-muted-foreground">
          Search by name or title to find a record. A table of every {label} will show here once the staff API can list them (admin notes A19).
        </p>
      )}
      {found.isFetching && <Loading label="Searching…" />}
      <ErrorNote error={found.error} />
      {found.data && found.data.length === 0 && <p className="text-note">No {label} matches “{query}”.</p>}
      {found.data && found.data.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-row-meta text-muted-foreground">
            {found.data.length} found for “{query}”
          </p>
          <ul className="flex flex-col divide-y-2 divide-border rounded-md border-2 border-border bg-card">
            {found.data.map((r) => (
              <li key={r.id}>
                <Link href={`/admin/record?id=${encodeURIComponent(r.id)}`} className="flex flex-wrap items-center gap-2 p-3 hover:bg-accent">
                  <span className="font-bold">{r.title ?? r.id}</span>
                  {r.withdrawn ? <Badge tone="bad">Withdrawn</Badge> : <Badge tone="ok">Live</Badge>}
                  <span className="w-full text-row-meta break-all text-muted-foreground">{r.id}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

    </section>
  );
}
