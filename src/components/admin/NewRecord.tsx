"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "./Button";
import { consoleRoutes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { canEdit, offerTarget, recordPath, staff, type KindSpec, type NextOffer, type RecordDetail } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { BulkAdd, RecordForm } from "./lazy";
import { fieldLabels, kindHref, splitLabel } from "./catalogue";
import { CHILDREN } from "./hints";
import { leaving } from "./LeaveGuard";
import { Crumbs, ErrorNote, kindCrumbs, useKinds, useRecordTitle, choiceClass } from "./parts";
import { lastList } from "./remember";
import { PageSkeleton } from "./Skeleton";

/**
 * Add a record of a kind: editors and admins, kinds with `can_create`. Opened from a parent record (N50 rule 1), it is
 * added on the parent's page (POST /records/{parent}/add/{kind}, A33): the server fills `parentField` with `parent`.
 * A contest of a general election or a ward of a local body can also be added many at once (BulkAdd). `values` (JSON)
 * and `source` (a source ID) prefill the form, as a `next` offer does. After saving, the answer's `next` offers
 * (follow-on records already filled in) are shown; with none, the new record opens.
 */
export function NewRecord({ kind, parentField, parent, values, source, bulk: bulkFirst }: { kind: string; parentField?: string; parent?: string; values?: string; source?: string; bulk?: boolean }) {
  const me = useMe();
  const router = useRouter();
  const queryClient = useQueryClient();
  const kinds = useKinds();
  const parentTitle = useRecordTitle(parent);
  // The same query as useRecordTitle, read here for the election's type.
  const parentRecord = useQuery({
    queryKey: ["staff", "record", parent],
    enabled: !!parent,
    staleTime: 60_000,
    retry: false,
    queryFn: () => staff<RecordDetail>(recordPath(parent!)),
  });
  const prefill = useMemo(() => {
    try {
      const v: unknown = values ? JSON.parse(values) : {};
      return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }, [values]);
  const [bulk, setBulk] = useState(!!bulkFirst);
  const [saved, setSaved] = useState<{ id: string; next: NextOffer[] } | null>(null);
  /** After any save: every answer is old, so the page opened next reads its lists and counts again. */
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["staff"] });

  if (kinds.isPending) return <PageSkeleton />;
  if (kinds.error) return <ErrorNote error={kinds.error} onRetry={kinds.refetch} />;
  const spec = kinds.data.find((k) => k.kind === kind);
  if (!spec) return <p className="text-note">There is no kind “{kind}”.</p>;
  if (!canEdit(me)) return <p className="text-note">Adding records needs the editor or admin role.</p>;
  if (!spec.can_create) return <p className="text-note">{spec.label} records cannot be added here (the API does not allow it).</p>;

  // Only a link the console knows as parent → child is set from the address; anything else is ignored.
  const linked = !!parent && !!parentField && Object.values(CHILDREN).some((list) => list.some((c) => c.kind === kind && c.field === parentField));
  const field = linked ? spec.fields.find((f) => f.key === parentField) : undefined;
  const name = splitLabel(spec.label).name;
  const electionType = parentRecord.data?.fields.find((f) => f.key === "election_type_code")?.shown?.value;
  const bulkMode =
    field && kind === "contest" && field.key === "election_id" && typeof electionType === "string" && electionType.endsWith("_general")
      ? "contests"
      : field && kind === "ward" && field.key === "local_body_id"
        ? "wards"
        : null;

  return (
    <section className="flex max-w-5xl flex-col gap-4">
      <div>
        <Crumbs
          items={[
            ...(field && parent && parentRecord.data ? [...kindCrumbs(kinds.data, parentRecord.data.kind), { label: parentTitle ?? "…", href: consoleRoutes.record(parent) }] : kindCrumbs(kinds.data, kind)),
            { label: `Add ${name.toLowerCase()}` },
          ]}
        />
        <h1 className="text-page-title">Add {name.toLowerCase()}</h1>
        {!saved && (
          <p className="text-note text-muted-foreground">
            {field && parent ? (
              <>
                For <strong className="text-foreground">{parentTitle ?? "…"}</strong>; the link is filled in for you. Preview it before anything is saved.
              </>
            ) : (
              "Fill in the fields, say where they come from, then preview. Nothing is saved until you confirm."
            )}
          </p>
        )}
      </div>

      {saved ? (
        <NextOffers saved={saved} kinds={kinds.data} />
      ) : (
        <>
          {bulkMode && parent && (
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="How many to add">
              {[
                { on: false, label: `One ${name.toLowerCase()}`, hint: "Fill in every detail of it now" },
                bulkMode === "contests"
                  ? { on: true, label: "Every seat at once", hint: "One contest for each seat of this election" }
                  : { on: true, label: "A range of wards", hint: "Ward 1 to the last, in one step" },
              ].map((c) => (
                <label
                  key={c.label}
                  className={cn(choiceClass(bulk === c.on), "block")}
                >
                  <input type="radio" name="add-how" className="sr-only" checked={bulk === c.on} onChange={() => setBulk(c.on)} />
                  <span className="block font-bold">{c.label}</span>
                  <span className="block text-row-meta text-muted-foreground">{c.hint}</span>
                </label>
              ))}
            </div>
          )}
          <div className="rounded-md border border-border bg-card px-4 pt-4 sm:px-5">
            {bulkMode && parent && bulk ? (
              <BulkAdd mode={bulkMode} parent={parent} prefillSource={source} onDone={() => (refresh(), router.push(consoleRoutes.record(parent)))} onCancel={() => router.push(consoleRoutes.record(parent))} />
            ) : (
              <RecordForm
                kind={spec}
                parent={field && parent ? { id: parent, field: field.key } : undefined}
                prefill={prefill}
                prefillSource={source}
                onCancel={() => router.push(field && parent ? consoleRoutes.record(parent) : lastList(kindHref(kind)))}
                onAnother={(id) => {
                  toast.success(`${name} added. Its source and reason are kept for the next one.`, { action: { label: "Open it", onClick: () => leaving(() => router.push(consoleRoutes.record(id))) } });
                  refresh();
                }}
                onSaved={(id, answer) => {
                  toast.success(`${name} added. Its values show a ? until a checker verifies them.`);
                  refresh();
                  if (answer.next?.length) setSaved({ id, next: answer.next });
                  else router.push(consoleRoutes.record(id));
                }}
              />
            )}
          </div>
        </>
      )}
    </section>
  );
}

/** The `next` offers of a save (A33): each opens the add page already filled in. */
export function NextOffers({ saved, kinds }: { saved: { id: string; next: NextOffer[] }; kinds: KindSpec[] }) {
  return (
    <section aria-label="What to add next" className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 text-note">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="inline-flex items-center gap-2 text-panel-title">
            <CheckIcon aria-hidden className="size-4" />
            Saved
          </h2>
          <p className="text-muted-foreground">You may want to add these next. The form opens already filled in.</p>
        </div>
        <Button asChild variant="outline">
          <Link href={consoleRoutes.record(saved.id)}>Open the new record</Link>
        </Button>
      </div>
      <ul className="flex flex-col divide-y divide-line border-t border-line">
        {saved.next.map((o) => {
          const t = offerTarget(o);
          const labels = fieldLabels(kinds.find((k) => k.kind === t?.kind)?.fields ?? []);
          const href =
            t &&
            `/admin/new?${new URLSearchParams({
              kind: t.kind,
              parent: t.parent,
              ...(t.field && { field: t.field }),
              ...(Object.keys(t.values).length > 0 && { values: JSON.stringify(t.values) }),
              ...(t.source && { source: t.source }),
              ...(t.bulk && { bulk: "1" }),
            })}`;
          return (
            <li key={`${o.action}/${o.path}`} className="flex flex-wrap items-center justify-between gap-3 py-3 last:pb-0">
              <div className="min-w-0">
                <strong>{o.label}</strong>
                {o.note && <span className="block text-muted-foreground">{o.note}</span>}
                {(o.missing?.length ?? 0) > 0 && <span className="block text-row-meta text-muted-foreground">Still to pick: {o.missing!.map((k) => labels[k] ?? k).join(", ")}.</span>}
              </div>
              {href && (
                <Button asChild>
                  <Link href={href} aria-label={o.label}>
                    <PlusIcon aria-hidden className="size-4" />
                    Add
                  </Link>
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
