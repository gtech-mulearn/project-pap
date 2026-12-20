"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { canEdit } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { splitLabel } from "./catalogue";
import { ErrorNote, Loading, useKinds } from "./parts";
import { RecordForm } from "./RecordForm";

/** Add a record of a kind (POST /kinds/{kind}/records, §29): editors and admins, kinds with `can_create`. */
export function NewRecord({ kind }: { kind: string }) {
  const me = useMe();
  const router = useRouter();
  const kinds = useKinds();
  if (kinds.isPending) return <Loading />;
  if (kinds.error) return <ErrorNote error={kinds.error} />;
  const spec = kinds.data.find((k) => k.kind === kind);
  if (!spec) return <p className="text-note">There is no kind “{kind}”.</p>;
  if (!canEdit(me)) return <p className="text-note">Adding records needs the editor or admin role.</p>;
  if (!spec.can_create) return <p className="text-note">{spec.label} records cannot be added here (the API does not allow it).</p>;

  return (
    <section className="flex flex-col gap-5">
      <p className="text-row-meta text-muted-foreground">
        <Link href="/admin" className="underline-offset-4 hover:underline">
          Dashboard
        </Link>
        {" › "}
        <Link href={`/admin?kind=${encodeURIComponent(kind)}`} className="underline-offset-4 hover:underline">
          {spec.label}
        </Link>
      </p>
      <h1 className="text-section-title font-bold">Add {splitLabel(spec.label).name.toLowerCase()}</h1>
      <p className="text-note text-muted-foreground">
        Fill in the required fields and cite a source. Preview the change first: nothing is saved until you add the record.
      </p>
      <RecordForm
        kind={spec}
        onSaved={(id) => {
          toast.success("Record added. Its values show a ? until a checker verifies them.");
          router.push(`/admin/record?id=${encodeURIComponent(id)}`);
        }}
      />
    </section>
  );
}
