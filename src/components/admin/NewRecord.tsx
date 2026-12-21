"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui";
import { canEdit, offerTarget, recordPath, staff, type KindSpec, type NextOffer, type RecordDetail } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { BulkAdd } from "./BulkAdd";
import { fieldLabels, splitLabel } from "./catalogue";
import { CHILDREN } from "./hints";
import { ErrorNote, Loading, useKinds, useRecordTitle } from "./parts";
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
    <section className="flex flex-col gap-5">
      <p className="text-row-meta text-muted-foreground">
        <Link href="/admin" className="underline-offset-4 hover:underline">
          Dashboard
        </Link>
        {" › "}
        {field && parent ? (
          <Link href={recordHref(parent)} className="underline-offset-4 hover:underline">
            {parentTitle ?? "…"}
          </Link>
        ) : (
          <Link href={`/admin?kind=${encodeURIComponent(kind)}`} className="underline-offset-4 hover:underline">
            {spec.label}
          </Link>
        )}
      </p>
      <h1 className="text-section-title font-bold">Add {name.toLowerCase()}</h1>

      {saved ? (
        <NextOffers saved={saved} kinds={kinds.data} />
      ) : (
        <>
          {field && parent && (
            <p className="rounded-md border-2 border-border bg-card p-3 text-note">
              {field.label}: <strong>{parentTitle ?? "…"}</strong>. The new {name.toLowerCase()} is linked to it automatically.
            </p>
          )}
          {bulkMode && parent && (
            <div className="flex flex-wrap gap-4 text-note" role="radiogroup" aria-label="How many to add">
              <label className="flex items-center gap-2">
                <input type="radio" name="add-how" checked={!bulk} onChange={() => setBulk(false)} />
                One {name.toLowerCase()}
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="add-how" checked={bulk} onChange={() => setBulk(true)} />
                {bulkMode === "contests" ? "A contest for every seat, in one step" : "A range of wards, in one step"}
              </label>
            </div>
          )}
          <p className="text-note text-muted-foreground">
            Fill in the required fields and cite a source. Preview the change first: nothing is saved until you confirm it.
          </p>
          {bulkMode && parent && bulk ? (
            <BulkAdd mode={bulkMode} parent={parent} prefillSource={source} onDone={() => router.push(recordHref(parent))} />
          ) : (
            <RecordForm
              kind={spec}
              parent={field && parent ? { id: parent, field: field.key } : undefined}
              prefill={prefill}
              prefillSource={source}
              onSaved={(id, answer) => {
                toast.success(`${name} added. Its values show a ? until a checker verifies them.`);
                if (answer.next?.length) setSaved({ id, next: answer.next });
                else router.push(recordHref(id));
              }}
            />
          )}
        </>
      )}
    </section>
  );
}

/** The `next` offers of a save (A33): each opens the add page already filled in. */
function NextOffers({ saved, kinds }: { saved: { id: string; next: NextOffer[] }; kinds: KindSpec[] }) {
  return (
    <section aria-label="What to add next" className="flex flex-col gap-3 rounded-md border-2 border-foreground bg-card p-4 text-note">
      <p className="font-bold">Saved. You may want to add these next:</p>
      <ul className="flex flex-col gap-3">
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
            <li key={`${o.action}/${o.path}`} className="flex flex-col gap-1">
              {href ? (
                <Link className={buttonVariants({ variant: "outline" })} href={href}>
                  {o.label}
                </Link>
              ) : (
                <strong>{o.label}</strong>
              )}
              {o.note && <span className="text-muted-foreground">{o.note}</span>}
              {(o.missing?.length ?? 0) > 0 && <span>Still to pick: {o.missing!.map((k) => labels[k] ?? k).join(", ")}.</span>}
            </li>
          );
        })}
      </ul>
      <Link className="self-start underline" href={recordHref(saved.id)}>
        Open the new record
      </Link>
    </section>
  );
}
