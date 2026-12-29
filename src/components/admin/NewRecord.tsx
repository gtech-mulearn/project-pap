"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { canEdit, offerTarget, recordPath, staff, type KindSpec, type NextOffer, type RecordDetail } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { BulkAdd } from "./BulkAdd";
import { fieldLabels, splitLabel } from "./catalogue";
import { CHILDREN } from "./hints";
import { Crumbs, ErrorNote, Loading, kindCrumbs, useKinds, useRecordTitle } from "./parts";
import { RecordForm } from "./RecordForm";

const recordHref = (id: string) => `/admin/record?id=${encodeURIComponent(id)}`;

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

  if (kinds.isPending) return <Loading />;
  if (kinds.error) return <ErrorNote error={kinds.error} />;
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
    <section className="flex max-w-5xl flex-col gap-5">
      <div>
        <Crumbs
          items={[
            ...(field && parent && parentRecord.data ? [...kindCrumbs(kinds.data, parentRecord.data.kind), { label: parentTitle ?? "…", href: recordHref(parent) }] : kindCrumbs(kinds.data, kind)),
            { label: `Add ${name.toLowerCase()}` },
          ]}
        />
        <h1 className="mt-1 text-district-name">Add {name.toLowerCase()}</h1>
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
                  className={cn(
                    "cursor-pointer rounded-md border-2 px-4 py-3 text-note focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-label",
                    bulk === c.on ? "border-foreground bg-secondary" : "border-border bg-card hover:bg-accent",
                  )}
                >
                  <input type="radio" name="add-how" className="sr-only" checked={bulk === c.on} onChange={() => setBulk(c.on)} />
                  <span className="block font-bold">{c.label}</span>
                  <span className="block text-row-meta text-muted-foreground">{c.hint}</span>
                </label>
              ))}
            </div>
          )}
          <div className="rounded-md border-2 border-border bg-card px-4 pt-5 sm:px-6">
            {bulkMode && parent && bulk ? (
              <BulkAdd mode={bulkMode} parent={parent} prefillSource={source} onDone={() => router.push(recordHref(parent))} onCancel={() => router.push(recordHref(parent))} />
            ) : (
              <RecordForm
                kind={spec}
                parent={field && parent ? { id: parent, field: field.key } : undefined}
                prefill={prefill}
                prefillSource={source}
                onCancel={() => router.push(field && parent ? recordHref(parent) : `/admin?kind=${encodeURIComponent(kind)}`)}
                onSaved={(id, answer) => {
                  toast.success(`${name} added. Its values show a ? until a checker verifies them.`);
                  if (answer.next?.length) setSaved({ id, next: answer.next });
                  else router.push(recordHref(id));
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
    <section aria-label="What to add next" className="flex flex-col gap-4 rounded-md border-2 border-border bg-card p-5 text-note">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="inline-flex items-center gap-2 text-brand">
            <CheckIcon aria-hidden className="size-5" />
            Saved
          </h2>
          <p className="text-muted-foreground">You may want to add these next. The form opens already filled in.</p>
        </div>
        <Button asChild variant="outline" size="back" className="h-10 px-4">
          <Link href={recordHref(saved.id)}>Open the new record</Link>
        </Button>
      </div>
      <ul className="flex flex-col divide-y-2 divide-line border-t-2 border-line">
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
                <Button asChild size="back" className="h-10 gap-2 px-4">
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
