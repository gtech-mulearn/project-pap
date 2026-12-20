"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { canEdit } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { splitLabel } from "./catalogue";
import { CHILDREN } from "./hints";
import { ErrorNote, Loading, useKinds, useRecordTitle } from "./parts";
import { RecordForm } from "./RecordForm";

/**
 * Add a record of a kind (POST /kinds/{kind}/records, §29): editors and admins, kinds with `can_create`. Opened from
 * a parent record (admin notes N50 rule 1), `parentField` is filled with `parent` and not shown: the new record is
 * linked to that parent by the page. Saving opens the new record (its parent cannot list it until admin notes A5–A25).
 */
export function NewRecord({ kind, parentField, parent }: { kind: string; parentField?: string; parent?: string }) {
  const me = useMe();
  const router = useRouter();
  const kinds = useKinds();
  const parentTitle = useRecordTitle(parent);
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

  return (
    <section className="flex flex-col gap-5">
      <p className="text-row-meta text-muted-foreground">
        <Link href="/admin" className="underline-offset-4 hover:underline">
          Dashboard
        </Link>
        {" › "}
        {field && parent ? (
          <Link href={`/admin/record?id=${encodeURIComponent(parent)}`} className="underline-offset-4 hover:underline">
            {parentTitle ?? "…"}
          </Link>
        ) : (
          <Link href={`/admin?kind=${encodeURIComponent(kind)}`} className="underline-offset-4 hover:underline">
            {spec.label}
          </Link>
        )}
      </p>
      <h1 className="text-section-title font-bold">Add {name.toLowerCase()}</h1>
      {field && parent && (
        <p className="rounded-md border-2 border-border bg-card p-3 text-note">
          {field.label}: <strong>{parentTitle ?? "…"}</strong>. The new {name.toLowerCase()} is linked to it automatically.
        </p>
      )}
      <p className="text-note text-muted-foreground">
        Fill in the required fields and cite a source. Preview the change first: nothing is saved until you confirm it.
      </p>
      <RecordForm
        kind={spec}
        fixed={field && parent ? { [field.key]: parent } : undefined}
        onSaved={(id) => {
          toast.success(`${name} added. Its values show a ? until a checker verifies them.`);
          router.push(`/admin/record?id=${encodeURIComponent(id)}`);
        }}
      />
    </section>
  );
}
